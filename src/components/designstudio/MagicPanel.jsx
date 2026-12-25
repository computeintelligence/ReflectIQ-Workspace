import { Eraser, Loader2, ScanSearch } from "lucide-react";
import { findClip } from "@/lib/studio/project";

function Tool({ icon: Icon, title, text, onClick, disabled, busy }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-start gap-3 rounded-xl border border-[#e8e8eb] bg-white p-3 text-left transition-colors hover:bg-[#f6f6f8] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f1ff] text-[#5a3de0]">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
      </span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-semibold text-[#141418]">{title}</span>
        <span className="mt-0.5 block text-[11.5px] leading-snug text-[#6f6f78]">{text}</span>
      </span>
    </button>
  );
}

// AI picture tools: act on the picture selected on the canvas.
export default function MagicPanel({ project, selectedId, magic, actions }) {
  const found = findClip(project, selectedId);
  const picture = found?.clip.type === "image" ? found.clip : null;
  const busy = Boolean(magic);
  return (
    <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
      <p className="rounded-xl bg-[#f6f6f8] px-3 py-2 text-[11.5px] leading-relaxed text-[#6f6f78]">
        {picture ? `Selected: ${picture.label || "picture"}` : "Select a picture on the canvas to use these tools."}
      </p>
      <Tool
        icon={Eraser}
        title="Remove background"
        text="Cuts the subject out and makes everything else transparent."
        disabled={!picture || busy}
        busy={busy}
        onClick={() => actions.removeBg(picture.id)}
      />
      <Tool
        icon={ScanSearch}
        title="Extract objects"
        text="Pulls each object out of the picture as its own layer you can click and drag."
        disabled={!picture || busy}
        onClick={() => actions.extractObjects(picture.id)}
      />
      {busy && (
        <p role="status" className="flex items-center gap-2 text-[11.5px] text-[#5a3de0]">
          <Loader2 className="h-3 w-3 animate-spin" /> {magic}
        </p>
      )}
      <p className="text-[11px] leading-snug text-[#8a8a93]">The first run downloads the cut-out model, so it can take a little longer.</p>
    </div>
  );
}
