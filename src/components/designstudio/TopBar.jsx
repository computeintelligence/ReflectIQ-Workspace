import { useEffect, useState } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, Cloud, CloudOff, Film, ImageIcon, Loader2, PanelsTopLeft, Pencil, Share2, Upload } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import { IconButton } from "@/components/designstudio/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

function ago(date, now) {
  if (!date) return "";
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return `${Math.round(hours / 24)} days ago`;
}

export default function TopBar({ name, onName, save, panels, onPanels, onShare, onExport, busy, still = false, motion = false, aiOpen = false, onAi }) {
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="flex h-11 shrink-0 items-center gap-3">
      <Link
        to="/design"
        search={{ tab: "projects" }}
        aria-label="Back to your projects"
        className="flex h-8 w-6 shrink-0 items-center justify-center text-[#141418] transition-opacity hover:opacity-60"
      >
        <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </Link>

      <label className="group flex min-w-0 items-center gap-1.5">
        {/* The hidden copy sizes the field to the title, so the pencil sits beside it. */}
        <span className="grid min-w-0 max-w-[320px]">
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-1 py-0.5 text-[14px] font-semibold">
            {name || " "}
          </span>
          <input
            value={name}
            onChange={(event) => onName(event.target.value)}
            aria-label="Design name"
            maxLength={80}
            size={1}
            className="col-start-1 row-start-1 w-full min-w-0 truncate rounded-md bg-transparent px-1 py-0.5 text-[14px] font-semibold text-[#141418] outline-none focus:bg-white focus:ring-1 focus:ring-[#141418]"
          />
        </span>
        <Pencil className="h-3.5 w-3.5 shrink-0 text-[#8a8a93]" aria-hidden="true" />
      </label>

      <div className="ml-auto flex items-center gap-3">
        <span className="hidden items-center gap-1.5 text-[12px] text-[#6f6f78] lg:flex" role="status">
          {save.state === "saving" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : save.state === "error" ? (
            <CloudOff className="h-3.5 w-3.5 text-[#c0392b]" />
          ) : (
            <Cloud className="h-3.5 w-3.5" />
          )}
          {save.state === "saving"
            ? "Saving…"
            : save.state === "error"
              ? "Couldn't save — retrying"
              : save.state === "dirty"
                ? "Unsaved changes"
                : `Last saved ${ago(save.at, now)}`}
        </span>
        <UserAvatar user={user} size="sm" className="h-8 w-8 ring-2 ring-white" />
        <IconButton label={panels ? "Hide the side panels" : "Show the side panels"} active={!panels} onClick={onPanels}>
          <PanelsTopLeft className="h-4 w-4" />
        </IconButton>

        <button
          type="button"
          onClick={onAi}
          aria-pressed={aiOpen}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-semibold transition-colors",
            aiOpen ? "border-[#6d4aff] bg-[#6d4aff] text-white" : "border-[#d9d0ff] bg-[#f4f1ff] text-[#5a3de0] hover:bg-[#ebe6ff]"
          )}
        >
          <AiMark className="h-3.5 w-3.5" /> ReflectIQ
        </button>

        <button
          type="button"
          onClick={onShare}
          disabled={busy}
          className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e8e8eb] bg-white px-3.5 text-[12.5px] font-semibold text-[#141418] hover:bg-[#f3f3f5] disabled:opacity-60"
        >
          <Share2 className="h-3.5 w-3.5" /> Share
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={busy}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-xl bg-[#141418] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#2a2a30] disabled:opacity-60"
            )}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Export
            <ChevronDown className="h-3 w-3 opacity-70" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {still ? (
              <>
                {motion && (
                  <DropdownMenuItem onClick={() => onExport("video")}>
                    <Film className="mr-2 h-4 w-4" /> Video (with footage)
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onExport("png")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> PNG · full size
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport("png2x")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> PNG · 2× resolution
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport("jpg")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> JPG · small file
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport("webp")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> WebP · web
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem onClick={() => onExport("video")}>
                  <Film className="mr-2 h-4 w-4" /> Video (full timeline)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport("png")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Current frame · PNG
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExport("jpg")}>
                  <ImageIcon className="mr-2 h-4 w-4" /> Current frame · JPG
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
