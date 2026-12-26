import { useEffect, useState } from "react";
import { durationLabel } from "@/components/meet/room/room-utils";

const FLOAT_CSS = `
@keyframes meet-float { 0% { transform: translateY(0); opacity: 0 } 10% { opacity: 1 } 75% { opacity: 1 } 100% { transform: translateY(-45svh); opacity: 0 } }
@keyframes meet-fade { 0%, 100% { opacity: 0 } 10%, 80% { opacity: 1 } }
.meet-reaction { animation: meet-float 4s ease-out forwards }
@media (prefers-reduced-motion: reduce) { .meet-reaction { animation-name: meet-fade } }
`;

function laneFor(id) {
  let sum = 0;
  for (const char of String(id)) sum = (sum * 33 + char.charCodeAt(0)) % 997;
  return 6 + (sum % 40);
}

export function FloatingReactions({ reactions, onDone }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-live="polite">
      <style>{FLOAT_CSS}</style>
      {reactions.map((reaction) => (
        <div
          key={reaction.id}
          className="meet-reaction absolute bottom-3 flex flex-col items-center gap-1"
          style={{ left: `${laneFor(reaction.id)}%` }}
          onAnimationEnd={() => onDone(reaction.id)}
        >
          <span className="text-[36px] leading-none">{String(reaction.emoji || "").slice(0, 8)}</span>
          <span className="max-w-[120px] truncate rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
            {reaction.name || "Guest"}
          </span>
        </div>
      ))}
    </div>
  );
}

const CAPTION_MS = 10000;

export function CaptionsOverlay({ lines }) {
  const last = lines[lines.length - 1];
  const [quietId, setQuietId] = useState(null);
  useEffect(() => {
    if (!last?.id) return undefined;
    const timer = setTimeout(() => setQuietId(last.id), CAPTION_MS);
    return () => clearTimeout(timer);
  }, [last?.id]);
  const shown = last && last.id !== quietId ? lines.slice(-2) : [];

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
      <div className="max-w-[720px] rounded-xl bg-black/80 px-4 py-2.5 text-[15px] leading-snug text-white" aria-live="polite">
        {shown.length ? (
          shown.map((line) => (
            <p key={line.id} className="break-words">
              <span className="mr-2 font-semibold text-[#a8c7fa]">{line.self ? "You" : line.author || "Guest"}</span>
              {line.text}
            </p>
          ))
        ) : (
          <p className="text-[13px] text-white/75">Captions are on. Words appear a few seconds after they are said.</p>
        )}
      </div>
    </div>
  );
}

export function CallTimer({ since }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className="tabular-nums">{durationLabel(now - since)}</span>;
}
