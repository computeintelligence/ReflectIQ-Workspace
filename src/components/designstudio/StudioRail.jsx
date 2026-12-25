import { Link } from "@tanstack/react-router";
import { ArrowLeft, CircleHelp, FolderOpen, House, LayoutTemplate, Music2, Settings, Shapes, Sparkles } from "lucide-react";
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

// The studio's own navigation: a narrow icon rail that replaces the workspace
// menu while the design studio is open.
export default function StudioRail({ active = "home", className }) {
  const { user } = useAuth();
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
