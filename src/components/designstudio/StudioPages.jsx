import { useEffect, useState } from "react";
import { Film, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import CanvasThumb from "@/components/designstudio/CanvasThumb";
import MediaPanel from "@/components/designstudio/MediaPanel";
import TemplatesPanel from "@/components/designstudio/TemplatesPanel";
import { RAIL_ITEMS } from "@/components/designstudio/StudioRail";
import { Panel, inputClass } from "@/components/designstudio/ui";
import { FONTS } from "@/lib/studio/library";
import { newProject } from "@/lib/studio/project";
import { createDesign, listDesigns } from "@/lib/studio/storage";
import { CREATE_PRESETS, IMAGE_PRESETS } from "@/lib/studio/templates";
import { cn } from "@/lib/utils";

const heading = "mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8a8a93]";

function Designs({ limit, onOpen }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    listDesigns()
      .then((list) => alive && setItems(list))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed) return <p role="alert" className="text-[12px] text-[#c0392b]">We couldn't load your designs.</p>;
  if (!items) return <Loader2 className="mx-auto h-4 w-4 animate-spin text-[#8a8a93]" aria-label="Loading designs" />;
  if (!items.length) return <p className="text-[12px] text-[#6f6f78]">No designs yet.</p>;
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {items.slice(0, limit).map(({ row, project }) => (
        <button key={row.id} type="button" onClick={() => onOpen(row.id)} className="min-w-0 text-left">
          <span className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#f1f1f3] p-1.5">
            <CanvasThumb project={project} width={200} className="max-h-full !w-auto max-w-full rounded-md" />
          </span>
          <span className="mt-1 block truncate text-[11.5px] font-medium text-[#141418]">{project.name}</span>
        </button>
      ))}
    </div>
  );
}

function HomePage({ onOpen }) {
  const [starting, setStarting] = useState(false);
  const start = async (project) => {
    setStarting(true);
    try {
      const row = await createDesign(project);
      await onOpen(row.id);
    } catch (error) {
      toast.error(error?.message || "We couldn't start that design.");
    } finally {
      setStarting(false);
    }
  };
  const choices = [
    ...IMAGE_PRESETS.map((preset) => ({ preset, mode: "image", bg: "#ffffff" })),
    ...CREATE_PRESETS.map((preset) => ({ preset })),
  ];
  return (
    <div className="space-y-4">
      <section>
        <h3 className={heading}>Create new</h3>
        <div className="grid grid-cols-2 gap-2">
          {choices.map(({ preset, mode, bg }) => (
            <button
              key={preset.id}
              type="button"
              disabled={starting}
              onClick={() => start(newProject({ name: `Untitled ${preset.label.toLowerCase()}`, ratio: preset.ratio, mode, bg }))}
              className="rounded-xl border border-[#e8e8eb] px-2.5 py-2 text-left hover:bg-[#f6f6f8] disabled:opacity-60"
            >
              <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#141418]">
                {mode ? <Plus className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />} <span className="truncate">{preset.label}</span>
              </span>
              <span className="text-[10.5px] text-[#8a8a93]">{preset.hint}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3 className={heading}>Recent</h3>
        <Designs limit={6} onOpen={onOpen} />
      </section>
    </div>
  );
}

// Brand colours go to the selected text or shape, otherwise to the background.
function BrandPage({ brand, onBrand, selected, actions }) {
  const [draft, setDraft] = useState("#6d4aff");
  const paint = (color) => {
    if (selected?.type === "text") actions.patch(selected.id, { style: { ...selected.style, color } });
    else if (selected?.type === "shape") actions.patch(selected.id, { fill: color, grad: null });
    else actions.setBackground(color, true);
  };
  return (
    <div className="space-y-4">
      <section>
        <h3 className={heading}>Brand colours</h3>
        <p className="mb-2 text-[11.5px] text-[#6f6f78]">Applies to the selected text or shape, or the background.</p>
        <div className="flex flex-wrap gap-2">
          {brand.colors.map((color) => (
            <button key={color} type="button" onClick={() => paint(color)} aria-label={`Use ${color}`} title={color} className="h-8 w-8 rounded-full border border-[#d4d4d9]" style={{ background: color }} />
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <input type="color" value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="New brand colour" className="h-8 w-11 cursor-pointer rounded-lg border border-[#e8e8eb] p-0.5" />
          <button type="button" onClick={() => !brand.colors.includes(draft) && onBrand({ colors: [...brand.colors, draft].slice(0, 12) })} className="h-8 rounded-lg border border-[#e8e8eb] px-3 text-[12px] font-semibold hover:bg-[#f6f6f8]">
            Add colour
          </button>
        </div>
      </section>
      <section>
        <h3 className={heading}>Brand fonts</h3>
        {[
          ["heading", "Headings"],
          ["body", "Body text"],
        ].map(([key, label]) => (
          <div key={key} className="mb-3">
            <label className="block text-[12px] font-medium">
              {label}
              <select value={brand[key]} onChange={(event) => onBrand({ [key]: event.target.value })} className={cn(inputClass, "mt-1 h-9")}>
                {Object.entries(FONTS).map(([id, font]) => (
                  <option key={id} value={id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={selected?.type !== "text"}
              onClick={() => actions.patch(selected.id, { style: { ...selected.style, font: brand[key] } })}
              className="mt-1 text-[11.5px] font-semibold text-[#5a3de0] disabled:text-[#a0a0a8]"
            >
              Apply to selected text
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

export default function StudioPages({ section, onClose, project, selected, uploading, brand, onBrand, actions, onOpenDesign }) {
  const title = RAIL_ITEMS.find((item) => item.id === section)?.label;
  const uploads = project.uploads || [];
  const media = { uploading, onAdd: actions.addMedia, onImport: actions.importFile };
  return (
    <Panel className="flex h-full min-h-0 w-full flex-col p-2.5">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[14px] font-semibold text-[#141418]">{title}</h2>
        <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="flex h-7 w-7 items-center justify-center text-[#6f6f78] hover:text-[#141418]">
          <X className="h-4 w-4" />
        </button>
      </div>
      {section === "templates" && <TemplatesPanel onApply={actions.applyTemplate} />}
      {section === "assets" && <MediaPanel uploads={uploads} {...media} />}
      {section === "audio" && <MediaPanel only="audio" uploads={uploads.filter((item) => item.type === "audio")} {...media} />}
      {(section === "home" || section === "projects" || section === "brand") && (
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {section === "home" && <HomePage onOpen={onOpenDesign} />}
          {section === "projects" && <Designs onOpen={onOpenDesign} />}
          {section === "brand" && <BrandPage brand={brand} onBrand={onBrand} selected={selected} actions={actions} />}
        </div>
      )}
    </Panel>
  );
}
