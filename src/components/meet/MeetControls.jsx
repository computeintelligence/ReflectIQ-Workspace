import { ChevronDown, Hand, Mic, MicOff, MonitorUp, PhoneOff, Smile, Video, VideoOff } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const REACTIONS = ["👍", "🎉", "👏", "❤️", "😄", "🙌"];

const TONES = {
  on: "border-line bg-surface text-ink hover:bg-canvas",
  off: "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318] hover:bg-[#FEE4E2]",
  accent: "border-brand-violet/40 bg-brand-violet/10 text-brand-violet hover:bg-brand-violet/15",
};

function Control({ icon: Icon, label, tone = "on", onClick, className, iconOnly }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 items-center gap-2 rounded-xl border text-[12px] font-medium transition-colors",
        iconOnly ? "w-10 justify-center" : "px-2.5",
        TONES[tone],
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {iconOnly ? null : <span className="hidden whitespace-nowrap sm:inline">{label}</span>}
    </button>
  );
}

// A control that toggles on press and lists its devices on the caret, the way
// the reference splits the camera and microphone buttons.
function SplitControl({ icon: Icon, label, tone = "on", onClick, items, activeId, onPick, menuLabel }) {
  return (
    <div className={cn("flex h-10 items-center overflow-hidden rounded-xl border", TONES[tone])}>
      <button
        type="button"
        onClick={onClick}
        className="flex h-full items-center gap-2 pl-2.5 pr-1.5 text-[12px] font-medium"
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden whitespace-nowrap sm:inline">{label}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${label} options`}
            className="grid h-full w-6 place-items-center border-l border-current/15"
          >
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 rounded-xl">
          <DropdownMenuLabel className="text-[11px] font-medium text-ink-muted">{menuLabel}</DropdownMenuLabel>
          {items.length ? (
            items.map((item) => (
              <DropdownMenuItem
                key={item.deviceId || item.label}
                onSelect={() => onPick(item.deviceId || "")}
                className="text-[12px]"
              >
                <span className="mr-2 w-3 text-primary">{item.deviceId === activeId ? "✓" : ""}</span>
                <span className="truncate">{item.label}</span>
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuItem disabled className="text-[12px]">
              No devices found
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onClick} className="text-[12px]">
            {label.includes("off") ? "Turn on" : `Turn off ${label.toLowerCase()}`}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function MeetControls({
  cameraOn,
  micOn,
  onToggleCamera,
  onToggleMic,
  cameras,
  mics,
  cameraId,
  micId,
  onPickCamera,
  onPickMic,
  sharing,
  onShare,
  onStopShare,
  handRaised,
  onRaiseHand,
  onReact,
  onLeave,
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-2 py-2.5 shadow-soft">
      <SplitControl
        icon={cameraOn ? Video : VideoOff}
        label={cameraOn ? "Camera" : "Camera off"}
        tone={cameraOn ? "on" : "off"}
        onClick={onToggleCamera}
        items={cameras}
        activeId={cameraId}
        onPick={onPickCamera}
        menuLabel="Camera"
      />
      <SplitControl
        icon={micOn ? Mic : MicOff}
        label={micOn ? "Mic" : "Mic off"}
        tone={micOn ? "on" : "off"}
        onClick={onToggleMic}
        items={mics}
        activeId={micId}
        onPick={onPickMic}
        menuLabel="Microphone"
      />

      <Control
        icon={MonitorUp}
        label={sharing ? "Stop sharing" : "Share screen"}
        tone={sharing ? "accent" : "on"}
        onClick={sharing ? onStopShare : onShare}
        iconOnly
      />

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Send a reaction"
            className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-ink transition-colors hover:bg-canvas"
          >
            <Smile className="h-4 w-4" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="center" className="w-auto rounded-xl p-1.5">
          <div className="flex items-center gap-1">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(emoji)}
                className="grid h-9 w-9 place-items-center rounded-lg text-[18px] transition-colors hover:bg-canvas"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <Control
        icon={Hand}
        label={handRaised ? "Lower hand" : "Raise Hand"}
        tone={handRaised ? "accent" : "on"}
        onClick={onRaiseHand}
      />

      <button
        type="button"
        onClick={onLeave}
        className="flex h-10 items-center gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-3 text-[12px] font-semibold text-[#B42318] transition-colors hover:bg-[#FEE4E2]"
      >
        <PhoneOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap">Leave Meeting</span>
      </button>
    </div>
  );
}
