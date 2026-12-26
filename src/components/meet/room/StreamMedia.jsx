import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Always muted: voices are played by CallAudio, so a face can move between
// layouts without its sound cutting out.
export function StreamVideo({ stream, contain, mirrored, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (node.srcObject !== stream) node.srcObject = stream || null;
    if (stream) node.play().catch(() => {});
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className={cn(
        "absolute inset-0 h-full w-full",
        contain ? "object-contain" : "object-cover",
        mirrored && "scale-x-[-1]",
        className
      )}
    />
  );
}

function Voice({ stream, speakerId }) {
  const ref = useRef(null);
  const trackKey = stream.getAudioTracks().map((track) => track.id).join(",");

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const tracks = stream.getAudioTracks();
    node.srcObject = tracks.length ? new MediaStream(tracks) : null;
    const play = () => {
      if (node.srcObject && node.paused) node.play().catch(() => {});
    };
    play();
    // If the browser held the sound back, the next press releases it.
    window.addEventListener("pointerdown", play);
    return () => {
      window.removeEventListener("pointerdown", play);
      node.srcObject = null;
    };
  }, [stream, trackKey]);

  useEffect(() => {
    ref.current?.setSinkId?.(speakerId || "").catch(() => {});
  }, [speakerId]);

  return <audio ref={ref} autoPlay className="hidden" />;
}

// Everyone else's microphone, and the sound of anything they present.
export function CallAudio({ peers, speakerId }) {
  return Object.entries(peers).flatMap(([id, peer]) =>
    [["camera", peer.camera], ["screen", peer.screen]]
      .filter(([, stream]) => stream)
      .map(([kind, stream]) => <Voice key={`${id}-${kind}`} stream={stream} speakerId={speakerId} />)
  );
}
