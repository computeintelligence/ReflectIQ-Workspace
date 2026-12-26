import { Link } from "@tanstack/react-router";
import { Compass, Grid2x2Plus, History, PanelLeftOpen, Plus, Search } from "lucide-react";
import { useShell } from "@/components/shell/ShellContext";
import AppsPopover from "@/components/shell/AppsPopover";
import CreateMenu from "@/components/shell/CreateMenu";
import BrandMark from "@/components/BrandMark";
import { cn } from "@/lib/utils";

const ICON = { className: "h-[18px] w-[18px]", strokeWidth: 1.5, "aria-hidden": true };
const ROUND = "round-button h-10 w-10";

// The menu folded to its icons: start something, search, home, every app and
// earlier chats, with the logo at the foot.
export default function MenuRail({ pathname, onExpand }) {
  const { openSearch, openRecent } = useShell();
  return (
    <aside aria-label="Menu" className="hidden w-[74px] shrink-0 flex-col items-center gap-2 py-7 print:hidden md:flex">
      <CreateMenu>
        <button type="button" aria-label="Create new" title="Create new" className="btn-brand grid h-10 w-10 place-items-center rounded-full">
          <Plus className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </CreateMenu>
      <button type="button" onClick={openSearch} aria-label="Search" title="Search" className={ROUND}><Search {...ICON} /></button>
      <Link to="/home" aria-label="Home" title="Home" aria-current={pathname === "/home" ? "page" : undefined} className={cn(ROUND, pathname === "/home" && "text-ink ring-1 ring-ink/25")}>
        <Compass {...ICON} />
      </Link>
      <AppsPopover pathname={pathname}>
        <button type="button" aria-label="All apps" title="All apps" className={cn(ROUND, "data-[state=open]:text-ink")}><Grid2x2Plus {...ICON} /></button>
      </AppsPopover>
      <button type="button" onClick={openRecent} aria-label="Recent chats" title="Recent chats" className={ROUND}><History {...ICON} /></button>

      <button type="button" onClick={onExpand} aria-label="Open the menu" title="Open the menu" aria-expanded="false" className={cn(ROUND, "mt-auto")}><PanelLeftOpen {...ICON} /></button>
      <Link to="/home" aria-label="ReflectIQ home" title="ReflectIQ"><BrandMark size={40} className="rounded-full" /></Link>
    </aside>
  );
}
