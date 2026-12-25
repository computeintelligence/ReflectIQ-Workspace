import { Link } from "@tanstack/react-router";
import { CircleHelp, FolderOpen, House, LayoutTemplate, Music2, Settings, Shapes, Sparkles } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

export const RAIL_ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "projects", label: "Projects", icon: FolderOpen },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "brand", label: "Brand Kit", icon: Shapes },
  { id: "assets", label: "Assets", icon: Sparkles },
  { id: "audio", label: "Audio", icon: Music2 },
];

function Burst() {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={16 + Math.cos(angle) * 5}
            y1={16 + Math.sin(angle) * 5}
            x2={16 + Math.cos(angle) * 12}
            y2={16 + Math.sin(angle) * 12}
          />
        );
      })}
    </svg>
  );
}

// The studio's own navigation: a narrow icon rail that replaces the workspace
// menu while the design studio is open.
export default function StudioRail({ active = "home" }) {
  const { user } = useAuth();
  return (
    <nav aria-label="Design studio" className="flex w-[76px] shrink-0 flex-col items-center gap-1 bg-white py-3">
      <Link
        to="/home"
        title="Back to the workspace"
        aria-label="Back to the workspace"
        className="mb-4 mt-1 flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#141418] text-white"
      >
        <Burst />
      </Link>

      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const on = active === item.id;
        return (
          <Link
            key={item.id}
            to="/design"
            search={{ tab: item.id }}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex w-[58px] flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium transition-colors",
              on ? "bg-[#f1f1f3] text-[#141418]" : "text-[#6f6f78] hover:bg-[#f6f6f8] hover:text-[#141418]"
            )}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}

      <div className="mt-auto flex flex-col items-center gap-1">
        <a
          href="mailto:support@reflectiq.app?subject=Design%20Studio%20help"
          className="flex w-[58px] flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium text-[#6f6f78] transition-colors hover:bg-[#f6f6f8] hover:text-[#141418]"
        >
          <CircleHelp className="h-[18px] w-[18px]" aria-hidden="true" />
          Help
        </a>
        <Link
          to="/settings"
          className="flex w-[58px] flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-medium text-[#6f6f78] transition-colors hover:bg-[#f6f6f8] hover:text-[#141418]"
        >
          <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
          Settings
        </Link>
        <Link to="/profile" aria-label="Your profile" className="mt-1">
          <UserAvatar user={user} size="sm" className="ring-0" />
        </Link>
      </div>
    </nav>
  );
}
