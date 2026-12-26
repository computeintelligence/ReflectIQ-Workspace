import { Link } from "@tanstack/react-router";
import { ArrowLeft, FolderOpen, House, LayoutTemplate, Music2, Shapes, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export const RAIL_ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "projects", label: "Projects", icon: FolderOpen },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "brand", label: "Brand Kit", icon: Shapes },
  { id: "assets", label: "Assets", icon: Sparkles },
  { id: "audio", label: "Audio", icon: Music2 },
];

// The studio's own navigation: a narrow icon rail that replaces the workspace
// menu while the design studio is open.
export default function StudioRail({ active, onSelect, className }) {
  return (
    <nav aria-label="Design studio" className={cn("flex w-[76px] shrink-0 flex-col items-center gap-1 bg-white py-3", className)}>
      <Link
        to="/home"
        title="Back to the app"
        aria-label="Back to the app"
        className="mb-3 mt-1 flex w-[58px] flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium text-[#141418] transition-colors hover:bg-[#f1f1f3]"
      >
        <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        Back
      </Link>

      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const on = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-pressed={on}
            className={cn(
              "flex w-[58px] flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium transition-colors",
              on ? "bg-[#f1f1f3] text-[#141418]" : "text-[#6f6f78] hover:bg-[#f6f6f8] hover:text-[#141418]"
            )}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
