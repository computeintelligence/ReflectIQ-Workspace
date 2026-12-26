import { useMemo, useState } from "react";
import CanvasThumb from "@/components/designstudio/CanvasThumb";
import { TEMPLATES } from "@/lib/studio/templates";
import { cn } from "@/lib/utils";

// Every built-in template, image and video alike.
export default function TemplatesPanel({ onApply }) {
  const [category, setCategory] = useState("All");
  const entries = useMemo(() => TEMPLATES.map((template) => ({ template, project: template.build() })), []);
  const categories = [...new Set(["All", "Video", ...entries.map((item) => item.template.category)])];
  const shown = entries.filter((item) => category === "All" || item.template.category === category || (category === "Video" && item.template.kind === "video"));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="no-scrollbar mb-2.5 flex gap-1 overflow-x-auto">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
            className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium", category === item ? "bg-[#141418] text-white" : "bg-[#f1f1f3] text-[#4a4a52] hover:bg-[#e9e9ec]")}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="columns-2 gap-2.5">
          {shown.map(({ template, project }) => (
            <button key={template.id} type="button" onClick={() => onApply(template)} title={`Use ${template.name}`} className="group mb-2.5 block w-full break-inside-avoid text-left">
              <span className="block overflow-hidden rounded-xl bg-[#e9e9ec] transition-shadow group-hover:shadow-[0_6px_18px_rgba(16,16,20,0.18)]">
                <CanvasThumb project={project} width={240} />
              </span>
              <span className="mt-1 block truncate text-[11px] font-medium text-[#141418]">{template.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
