import { useEffect, useRef, useState } from "react";

const RTC_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }],
};
const STATS_MS = 4000;
const ICE_BATCH_MS = 100;
// A short signalling drop shouldn't end a call whose media is still flowing.
const LEAVE_GRACE_MS = 5000;

const makeId = () => Math.random().toString(36).slice(2, 10);

// In a mesh everyone uploads once per person, so the picture gets lighter as
// the room fills.
function cameraBitrate(count) {
  if (count <= 2) return 1500000;
  if (count <= 5) return 600000;
  return 250000;
}

// The call itself: one WebRTC connection per person, set up over the room's
// signalling channel with the "perfect negotiation" pattern. Each connection
// has its own id, so if either side starts afresh the other does too instead of
// feeding new descriptions to an old connection.
export default function useMeetPeers({ selfId, joined, remotes, audioTrack, videoTrack, screen, sendSignal, onSignal }) {
  const [streams, setStreams] = useState({});
  const [quality, setQuality] = useState({});
  const peersRef = useRef(new Map());
  const callRef = useRef(null);
  const localRef = useRef({});
  localRef.current = { audioTrack, videoTrack, screen };

  useEffect(() => {
    if (!joined || typeof RTCPeerConnection === "undefined") return undefined;
    const peers = peersRef.current;
    // Constant for the whole call: tracks are swapped underneath it, so a new
    // camera or microphone needs no new negotiation.
    const outgoing = new MediaStream();
    let closed = false;

    const publish = () => {
      if (closed) return;
      const next = {};
      for (const [id, peer] of peers) {
        const live = [...peer.incoming.values()].filter((stream) => stream.getTracks().length);
        next[id] = {
          camera: live.find((stream) => stream.id === peer.cameraStreamId) || null,
          screen: live.find((stream) => stream.id === peer.screenStreamId) || null,
          state: peer.pc.connectionState,
        };
      }
      setStreams(next);
    };

    const signal = (peer, message) => {
      if (closed || peers.get(peer.id) !== peer) return;
      sendSignal(peer.id, {
        ...message,
        pc: peer.pcId,
        peerPc: peer.remotePc,
        cameraStreamId: outgoing.id,
        screenStreamId: localRef.current.screen?.id || null,
      });
    };

    const tuneBitrate = () => {
      for (const peer of peers.values()) {
        const sender = peer.senders.camera;
        const parameters = sender?.getParameters?.();
        if (!parameters?.encodings?.length) continue;
        parameters.encodings[0].maxBitrate = cameraBitrate(peers.size);
        sender.setParameters(parameters).catch(() => {});
      }
    };

    const syncTracks = (peer) => {
      const local = localRef.current;
      const { pc, senders } = peer;
      for (const [slot, track] of [["mic", local.audioTrack], ["camera", local.videoTrack]]) {
        if (senders[slot]) {
          if (senders[slot].track !== (track || null)) senders[slot].replaceTrack(track || null).catch(() => {});
        } else if (track) {
          senders[slot] = pc.addTrack(track, outgoing);
        }
      }
      if (peer.sentScreen === local.screen) return;
      for (const sender of peer.screenSenders) pc.removeTrack(sender);
      peer.screenSenders = local.screen ? local.screen.getTracks().map((track) => pc.addTrack(track, local.screen)) : [];
      peer.sentScreen = local.screen;
    };

    const drop = (id) => {
      const peer = peers.get(id);
      if (!peer) return;
      peers.delete(id);
      clearTimeout(peer.iceTimer);
      clearTimeout(peer.leaveTimer);
      peer.pc.close();
      setQuality((current) => {
        const { [id]: _gone, ...rest } = current;
        return rest;
      });
      publish();
    };

    const create = (id, remotePc = null) => {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      const peer = {
        id,
        pc,
        pcId: makeId(),
        remotePc,
        polite: selfId < id,
        makingOffer: false,
        ignoreOffer: false,
        answering: false,
        senders: {},
        screenSenders: [],
        sentScreen: null,
        incoming: new Map(),
        cameraStreamId: null,
        screenStreamId: null,
        iceQueue: [],
        iceTimer: null,
        leaveTimer: null,
        totals: null,
      };
      peers.set(id, peer);

      pc.onnegotiationneeded = async () => {
        try {
          peer.makingOffer = true;
          await pc.setLocalDescription();
          signal(peer, { description: pc.localDescription.toJSON() });
        } catch {
          // Closed while negotiating.
        } finally {
          peer.makingOffer = false;
        }
      };
      pc.onicecandidate = ({ candidate }) => {
        if (!candidate) return;
        peer.iceQueue.push(candidate.toJSON());
        if (peer.iceTimer) return;
        peer.iceTimer = setTimeout(() => {
          peer.iceTimer = null;
          signal(peer, { candidates: peer.iceQueue.splice(0) });
        }, ICE_BATCH_MS);
      };
      pc.ontrack = ({ track, streams: from }) => {
        const stream = from[0];
        if (!stream) return;
        if (!peer.incoming.has(stream.id)) {
          peer.incoming.set(stream.id, stream);
          stream.onremovetrack = publish;
          stream.onaddtrack = publish;
        }
        track.onended = publish;
        publish();
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") pc.restartIce();
        if (pc.connectionState === "connected") tuneBitrate();
        publish();
      };

      // Lets the other side know about this connection even if neither person
      // has anything to send yet.
      signal(peer, { hello: true });
      syncTracks(peer);
      publish();
      return peer;
    };

    const receive = async (message) => {
      let peer = peers.get(message.from);
      if (message.peerPc && message.peerPc !== peer?.pcId) return; // Meant for an earlier connection.
      if (!peer) {
        peer = create(message.from, message.pc);
      } else if (!message.peerPc && peer.remotePc && peer.remotePc !== message.pc) {
        drop(message.from);
        peer = create(message.from, message.pc);
      }
      peer.remotePc = message.pc;
      peer.cameraStreamId = message.cameraStreamId || peer.cameraStreamId;
      peer.screenStreamId = message.screenStreamId || null;
      const { pc } = peer;

      try {
        if (message.description) {
          const { description } = message;
          const ready = !peer.makingOffer && (pc.signalingState === "stable" || peer.answering);
          const collision = description.type === "offer" && !ready;
          peer.ignoreOffer = !peer.polite && collision;
          if (peer.ignoreOffer) return;
          peer.answering = description.type === "answer";
          try {
            await pc.setRemoteDescription(description);
          } finally {
            peer.answering = false;
          }
          if (description.type === "offer") {
            await pc.setLocalDescription();
            signal(peer, { description: pc.localDescription.toJSON() });
          }
          publish();
        }
        for (const candidate of message.candidates || []) {
          await pc.addIceCandidate(candidate).catch(() => {});
        }
      } catch (error) {
        if (pc.signalingState !== "closed") console.warn("Call setup failed", error);
      }
    };

    const measure = async () => {
      const next = {};
      for (const [id, peer] of [...peers]) {
        if (peer.pc.connectionState !== "connected") {
          // Keep trying: the network may come back long after the first failure.
          if (peer.pc.connectionState === "failed") peer.pc.restartIce();
          if (peer.pc.connectionState !== "new" && peer.pc.connectionState !== "connecting") next[id] = "poor";
          continue;
        }
        const report = await peer.pc.getStats().catch(() => null);
        if (!report) continue;
        let lost = 0;
        let received = 0;
        let delay = 0;
        report.forEach((stat) => {
          if (stat.type === "inbound-rtp") {
            lost += stat.packetsLost || 0;
            received += stat.packetsReceived || 0;
          }
          if (stat.type === "candidate-pair" && stat.nominated && stat.state === "succeeded") {
            delay = Math.max(delay, stat.currentRoundTripTime || 0);
          }
        });
        const before = peer.totals || { lost, received };
        peer.totals = { lost, received };
        const newLost = Math.max(0, lost - before.lost);
        const total = newLost + Math.max(0, received - before.received);
        const share = total ? newLost / total : 0;
        next[id] = share > 0.08 || delay > 0.5 ? "poor" : share > 0.02 || delay > 0.25 ? "fair" : "good";
      }
      if (!closed) setQuality(next);
    };

    callRef.current = {
      syncAll: () => peers.forEach(syncTracks),
      setRemotes: (ids) => {
        for (const id of ids) {
          const peer = peers.get(id);
          if (!peer) create(id);
          else {
            clearTimeout(peer.leaveTimer);
            peer.leaveTimer = null;
          }
        }
        for (const [id, peer] of peers) {
          if (!ids.includes(id) && !peer.leaveTimer) peer.leaveTimer = setTimeout(() => drop(id), LEAVE_GRACE_MS);
        }
        tuneBitrate();
      },
    };

    const stopListening = onSignal(receive);
    const timer = setInterval(measure, STATS_MS);

    return () => {
      closed = true;
      callRef.current = null;
      stopListening();
      clearInterval(timer);
      for (const peer of peers.values()) {
        clearTimeout(peer.iceTimer);
        clearTimeout(peer.leaveTimer);
        peer.pc.close();
      }
      peers.clear();
      setStreams({});
      setQuality({});
    };
  }, [joined, selfId, sendSignal, onSignal]);

  const remoteKey = remotes.map((person) => person.id).sort().join(",");
  useEffect(() => {
    if (joined) callRef.current?.setRemotes(remoteKey ? remoteKey.split(",") : []);
  }, [joined, remoteKey]);

  useEffect(() => {
    callRef.current?.syncAll();
  }, [joined, audioTrack, videoTrack, screen]);

  // Presence is the authority on whether someone is still presenting.
  const result = {};
  for (const person of remotes) {
    const found = streams[person.id];
    result[person.id] = {
      camera: found?.camera || null,
      screen: person.screenId ? found?.screen || null : null,
      state: found?.state || "new",
      quality: quality[person.id] || null,
    };
  }
  return result;
}
