import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import useMeetLevels from "@/hooks/useMeetLevels";
import useMeetMedia from "@/hooks/useMeetMedia";
import useMeetPeers from "@/hooks/useMeetPeers";
import useMeetRecorder from "@/hooks/useMeetRecorder";
import useMeetRoom from "@/hooks/useMeetRoom";
import useMeetShortcuts from "@/hooks/useMeetShortcuts";
import useMeetTranscriber from "@/hooks/useMeetTranscriber";
import { meetingDateLabel } from "@/lib/meet";
import MeetControls from "@/components/meet/MeetControls";
import ParticipantsPanel from "@/components/meet/ParticipantsPanel";
import TranscriberPanel from "@/components/meet/TranscriberPanel";
import { GreenRoom, LeavingScreen, LeftScreen } from "@/components/meet/room/GreenRoom";
import MeetStage from "@/components/meet/room/MeetStage";
import { ShortcutsDialog } from "@/components/meet/room/RoomInfo";
import { ChatPanel, RoomPanel } from "@/components/meet/room/RoomPanels";
import { CallTimer, CaptionsOverlay, FloatingReactions } from "@/components/meet/room/StageOverlays";
import { CallAudio } from "@/components/meet/room/StreamMedia";

const PANEL_TITLES = { chat: "Chat", people: "People", notes: "Notes" };
const EMPTY_SCENE = { tiles: [], screen: null, audio: [] };

// One meeting from start to finish: the green room, the call, and the screen
// after it. Nothing is announced or sent until `phase` is "call".
export default function MeetRoom({ roomId }) {
  const { user } = useAuth();
  const name = user?.full_name || user?.email?.split("@")[0] || "Guest";
  const title = `ReflectIQ Meet, ${meetingDateLabel()}`;

  const [phase, setPhase] = useState("lobby");
  const [joinedAt, setJoinedAt] = useState(0);
  const [callLength, setCallLength] = useState(0);
  const [handAt, setHandAt] = useState(0);
  const [pinnedId, setPinnedId] = useState(null);
  const [layout, setLayout] = useState("auto");
  const [panel, setPanel] = useState(null);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [readCount, setReadCount] = useState(0);
  const pipRef = useRef(null);
  const sceneRef = useRef(EMPTY_SCENE);

  const joined = phase === "call";
  const media = useMeetMedia({ active: phase !== "left" });
  const recorder = useMeetRecorder(sceneRef);

  const presence = joined
    ? {
        name,
        cameraOn: media.cameraOn,
        micOn: media.micOn,
        handAt,
        screenId: media.screen?.id || null,
        recording: recorder.recording,
        joinedAt,
      }
    : null;

  const { setMic } = media;
  const onMuted = useCallback(
    (by) => {
      setMic(false);
      toast(`${by} muted you`);
    },
    [setMic]
  );
  const room = useMeetRoom({ roomId, presence, onMuted });

  const others = useMemo(
    () =>
      room.participants
        .filter((person) => person.id !== room.selfId)
        .map((person) => ({ ...person, name: String(person.name || "Guest"), self: false }))
        .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0) || a.id.localeCompare(b.id)),
    [room.participants, room.selfId]
  );

  const peers = useMeetPeers({
    selfId: room.selfId,
    joined,
    remotes: others,
    audioTrack: media.audioTrack,
    videoTrack: media.videoTrack,
    screen: media.screen,
    sendSignal: room.sendSignal,
    onSignal: room.onSignal,
  });

  // Kept through "leaving" so the last words are still read back and saved.
  const transcriber = useMeetTranscriber({
    roomId,
    stream: joined || phase === "leaving" ? media.micStream : null,
    author: name,
    remoteLines: room.speech,
    onLine: room.shareLine,
  });

  const voices = { [room.selfId]: media.monitor };
  for (const person of others) voices[person.id] = peers[person.id]?.camera;
  const levels = useMeetLevels({ streams: voices, selfId: room.selfId, selfMuted: !media.micOn, enabled: joined });

  const me = { id: room.selfId, name, cameraOn: media.cameraOn, micOn: media.micOn, handAt, self: true };
  const people = [me, ...others];
  const streamOf = (person) => (person.self ? media.stream : peers[person.id]?.camera || null);

  const presenting = others.find((person) => peers[person.id]?.screen);
  const presenter = presenting
    ? { person: presenting, stream: peers[presenting.id].screen }
    : media.screen
      ? { person: me, stream: media.screen }
      : null;

  sceneRef.current = {
    tiles: people.map((person) => ({
      id: person.id,
      name: person.name,
      video: person.cameraOn ? streamOf(person) : null,
    })),
    screen: presenter ? { name: presenter.person.name, video: presenter.stream } : null,
    audio: [media.stream, media.screen, ...others.flatMap((person) => [peers[person.id]?.camera, peers[person.id]?.screen])],
  };

  const recordedBy = others.find((person) => person.recording);
  const isRecording = recorder.recording || Boolean(recordedBy);

  const received = room.chat.filter((message) => !message.self).length;
  const unread = panel === "chat" ? 0 : Math.max(0, received - readCount);
  useEffect(() => {
    if (panel === "chat") setReadCount(received);
  }, [panel, received]);

  // Picture in picture follows a shared screen, then whoever is talking.
  const talker =
    others.find((person) => person.id === levels.activeId && person.cameraOn && streamOf(person)) ||
    others.find((person) => person.cameraOn && streamOf(person)) ||
    (media.cameraOn ? me : null);
  const pipStream = presenter?.stream || (talker ? streamOf(talker) : null);
  useEffect(() => {
    const node = pipRef.current;
    if (!node || node.srcObject === pipStream) return;
    node.srcObject = pipStream;
    if (pipStream) node.play().catch(() => {});
  }, [pipStream, joined]);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  const togglePip = async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (!pipStream) toast("No one has their camera on");
      else await pipRef.current.requestPictureInPicture();
    } catch {
      toast("Picture in picture isn't available right now");
    }
  };

  const toggleFullscreen = () => {
    // The whole document, so menus and dialogs stay visible.
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => toast("Full screen isn't available here"));
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Invite link copied");
    } catch {
      toast("Copy the address from your browser to invite people");
    }
  };

  const toggleShare = async () => {
    if (media.screen) {
      media.stopShare();
      return;
    }
    const result = await media.shareScreen();
    if (result.reason) toast(result.reason);
  };

  const toggleRecording = () => {
    if (recorder.recording) recorder.stop();
    else if (recorder.start()) toast("Recording started. Everyone in the call can see this.");
    else toast("This browser can't record the call");
  };

  const mutePerson = (person) => {
    room.mutePerson(person.id);
    toast(`Asked ${person.name}'s device to mute`);
  };

  const togglePin = (id) => setPinnedId((current) => (current === id ? null : id));
  const toggleHand = () => setHandAt((at) => (at ? 0 : Date.now()));
  const togglePanel = (key) => setPanel((current) => (current === key ? null : key));

  const join = () => {
    setJoinedAt(Date.now());
    setHandAt(0);
    setPhase("call");
  };

  // Leaving is also the end of the notes: the last words are transcribed and the
  // whole meeting is saved to Storage before the devices are let go.
  const leave = async () => {
    if (phase !== "call") return;
    setCallLength(Date.now() - joinedAt);
    setPhase("leaving");
    setPanel(null);
    setPinnedId(null);
    recorder.stop();
    media.stopShare();
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const finished = transcriber.finish();
    // What was said is already on its way; nothing after this point is heard.
    if (media.audioTrack) media.audioTrack.enabled = false;
    await Promise.race([finished, new Promise((resolve) => setTimeout(resolve, 8000))]).catch(() => {});
    setPhase("left");
  };

  useMeetShortcuts(
    {
      mic: media.toggleMic,
      camera: media.toggleCamera,
      hand: toggleHand,
      captions: () => setCaptionsOn((on) => !on),
      help: () => setHelpOpen(true),
      startTalk: () => {
        if (media.micOn || !media.audioTrack) return false;
        media.setMic(true);
        return true;
      },
      endTalk: () => media.setMic(false),
    },
    joined
  );

  if (phase === "lobby") {
    return (
      <GreenRoom media={media} name={name} roomId={roomId} people={others} connected={room.connected} onJoin={join} />
    );
  }
  if (phase === "leaving") return <LeavingScreen />;
  if (phase === "left") return <LeftScreen length={callLength} onRejoin={join} />;

  const tileProps = (person) => ({
    person,
    stream: streamOf(person),
    state: peers[person.id]?.state,
    quality: peers[person.id]?.quality,
    speaking: levels.speaking.has(person.id),
    pinned: pinnedId === person.id,
    onPin: togglePin,
    onMute: person.self ? null : mutePerson,
  });

  return (
    <div className="flex h-[100svh] w-full flex-col overflow-hidden bg-[#0f1115]">
      <h1 className="sr-only">{title}</h1>
      <CallAudio peers={peers} speakerId={media.speakerId} />
      <video ref={pipRef} muted playsInline aria-hidden="true" className="pointer-events-none fixed bottom-0 left-0 h-px w-px opacity-0" />

      <div className="flex min-h-0 flex-1 gap-3 px-2 pt-2 md:px-3 md:pt-3">
        <main className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-h-7 flex-wrap items-center gap-2 px-1 text-[12px] font-medium text-white/80 lg:min-h-0">
            <span className="min-w-0 truncate lg:hidden">
              {roomId} · <CallTimer since={joinedAt} />
            </span>
            {isRecording ? (
              <span role="status" className="flex items-center gap-1.5 rounded-full bg-[#8c1d18] px-2.5 py-1 text-white">
                <span className="h-2 w-2 rounded-full bg-[#ffb4ab] motion-safe:animate-pulse" aria-hidden="true" />
                Recording{recorder.recording ? "" : ` by ${recordedBy.name}`}
              </span>
            ) : null}
            {room.connected ? null : (
              <span role="status" className="rounded-full bg-[#5c4300] px-2.5 py-1 text-[#ffdf9e]">
                Reconnecting…
              </span>
            )}
          </div>

          <div className="relative min-h-0 flex-1">
            <MeetStage
              people={people}
              layout={layout}
              presenter={presenter}
              pinnedId={pinnedId}
              activeId={levels.activeId}
              tileProps={tileProps}
              onStopShare={media.stopShare}
            />
            <FloatingReactions reactions={room.reactions} onDone={room.clearReaction} />
            {captionsOn ? <CaptionsOverlay lines={transcriber.lines} /> : null}
            {levels.talkingWhileMuted ? (
              <p role="status" className="absolute left-1/2 top-3 z-10 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-black/85 px-4 py-2 text-[13px] font-medium text-white">
                You are muted. Press M to unmute.
              </p>
            ) : null}
          </div>
        </main>

        {panel ? (
          <RoomPanel title={PANEL_TITLES[panel]} onClose={() => setPanel(null)}>
            {panel === "chat" ? <ChatPanel messages={room.chat} onSend={room.sendChat} /> : null}
            {panel === "people" ? (
              <ParticipantsPanel
                people={people}
                peers={peers}
                pinnedId={pinnedId}
                onPin={togglePin}
                onMute={mutePerson}
                onInvite={copyInvite}
              />
            ) : null}
            {panel === "notes" ? (
              <div className="flex min-h-0 flex-1 flex-col px-2 pb-2 [&>*]:min-h-0 [&>*]:flex-1">
                <TranscriberPanel transcriber={transcriber} />
              </div>
            ) : null}
          </RoomPanel>
        ) : null}
      </div>

      <MeetControls
        media={media}
        title={title}
        clock={<CallTimer since={joinedAt} />}
        roomId={roomId}
        panel={panel}
        onPanel={togglePanel}
        unread={unread}
        handRaised={Boolean(handAt)}
        onRaiseHand={toggleHand}
        onReact={room.react}
        onShare={toggleShare}
        captionsOn={captionsOn}
        onCaptions={() => setCaptionsOn((on) => !on)}
        layout={layout}
        onLayout={(value) => {
          setLayout(value);
          setPinnedId(null);
        }}
        recording={recorder.recording}
        onRecord={toggleRecording}
        fullscreen={fullscreen}
        onFullscreen={toggleFullscreen}
        onPip={togglePip}
        onShortcuts={() => setHelpOpen(true)}
        onInvite={copyInvite}
        onLeave={leave}
      />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
