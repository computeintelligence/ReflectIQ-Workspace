import {
  Captions,
  ChevronUp,
  Circle,
  Copy,
  Hand,
  Keyboard,
  LayoutGrid,
  Maximize,
  MessageSquare,
  Mic,
  MicOff,
  Minimize,
  MonitorUp,
  MoreVertical,
  NotebookPen,
  PhoneOff,
  PictureInPicture2,
  Smile,
  Square,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { MeetingInfo } from "@/components/meet/room/RoomInfo";

const REACTIONS = ["👍", "🎉", "👏", "❤️", "😂", "😮"];
const LAYOUTS = [
  ["auto", "Auto"],
  ["grid", "Grid"],
  ["speaker", "Speaker"],
  ["sidebar", "Side bar"],
];
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#a8c7fa] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1115]";
const ROUND = cn("relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors", FOCUS);
const IDLE = "bg-[#2a2d35] text-white hover:bg-[#383c46]";
const ACTIVE = "bg-[#a8c7fa] text-[#062e6f] hover:bg-[#c2d7fb]";
const OFF = "bg-[#f9dedc] text-[#8c1d18] hover:bg-[#f5cbc8]";
const MENU = "max-h-[70svh] w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-2xl";

// A mouse press shouldn't leave the button focused, or holding Space to talk
// would press it again.
const press = (action) => (event) => {
  if (event.detail) event.currentTarget.blur();
  action();
};

function Round({ icon: Icon, label, pressed, tone, badge, onClick, className }) {
  return (
    <button
      type="button"
      onClick={press(onClick)}
      aria-label={badge ? `${label}, ${badge} unread` : label}
      aria-pressed={pressed}
      title={label}
      className={cn(ROUND, tone || (pressed ? ACTIVE : IDLE), className)}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      {badge ? (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#dc362e] px-1 text-[11px] font-semibold text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </button>
  );
}

function DeviceGroup({ label, items, value, onPick }) {
  return (
    <>
      <DropdownMenuLabel className="text-[12px] font-medium text-muted-foreground">{label}</DropdownMenuLabel>
      {items.length ? (
        <DropdownMenuRadioGroup value={value} onValueChange={onPick}>
          {items.map((item, index) => (
            <DropdownMenuRadioItem key={item.deviceId} value={item.deviceId}>
              <span className="truncate">{item.label || `${label} ${index + 1}`}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      ) : (
        <DropdownMenuItem disabled>None found</DropdownMenuItem>
      )}
    </>
  );
}

function DeviceMenu({ label, children }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={cn("hidden h-11 w-7 place-items-center rounded-l-full bg-[#2a2d35] pl-1 text-white transition-colors hover:bg-[#383c46] md:grid", FOCUS)}
        >
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={12} className={MENU}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MicSettings({ media }) {
  return (
    <>
      <DeviceGroup label="Microphone" items={media.devices.mics} value={media.micId} onPick={media.setMicId} />
      {"setSinkId" in HTMLMediaElement.prototype ? (
        <DeviceGroup
          label="Speaker"
          items={media.devices.speakers}
          value={media.speakerId || "default"}
          onPick={media.setSpeakerId}
        />
      ) : null}
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem checked={media.noiseSuppression} onCheckedChange={media.toggleNoiseSuppression}>
        Reduce background noise
      </DropdownMenuCheckboxItem>
    </>
  );
}

function CameraSettings({ media }) {
  return (
    <>
      <DeviceGroup label="Camera" items={media.devices.cameras} value={media.cameraId} onPick={media.setCameraId} />
      {media.blurSupported ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={media.blurOn} onCheckedChange={media.toggleBlur}>
            Blur background
          </DropdownMenuCheckboxItem>
        </>
      ) : null}
    </>
  );
}

function ReactionRow({ onReact }) {
  return (
    <div className="flex justify-between gap-1">
      {REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onReact(emoji)}
          aria-label={`React with ${emoji}`}
          className="grid h-10 w-10 place-items-center rounded-full text-[22px] outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

function MenuRow({ icon: Icon, children, onSelect, className }) {
  return (
    <DropdownMenuItem onSelect={onSelect} className={cn("gap-3 py-2", className)}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </DropdownMenuItem>
  );
}

// The bar under the stage. Phones keep the essentials and find the rest in
// More; wider screens get the meeting's details and the panel buttons as well.
export default function MeetControls({
  media,
  title,
  clock,
  roomId,
  panel,
  onPanel,
  unread,
  handRaised,
  onRaiseHand,
  onReact,
  onShare,
  captionsOn,
  onCaptions,
  layout,
  onLayout,
  recording,
  onRecord,
  fullscreen,
  onFullscreen,
  onPip,
  onShortcuts,
  onInvite,
  onLeave,
}) {
  const sharing = Boolean(media.screen);
  const canShare = Boolean(navigator.mediaDevices?.getDisplayMedia);
  const shareLabel = sharing ? "Stop presenting" : "Present your screen";

  return (
    <footer className="flex shrink-0 items-center justify-center gap-3 px-3 py-3 text-white md:justify-between md:px-4">
      <div className="hidden min-w-0 flex-1 lg:block">
        <p className="truncate text-[14px] font-medium">{title}</p>
        <p className="truncate text-[12px] text-white/65">{clock}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2" role="toolbar" aria-label="Call controls">
        <div className="flex items-center">
          <DeviceMenu label="Audio settings">
            <MicSettings media={media} />
          </DeviceMenu>
          <Round
            icon={media.micOn ? Mic : MicOff}
            label={media.micOn ? "Turn off microphone" : "Turn on microphone"}
            pressed={media.micOn}
            tone={media.micOn ? IDLE : OFF}
            onClick={media.toggleMic}
            className="md:rounded-l-none"
          />
        </div>
        <div className="flex items-center">
          <DeviceMenu label="Video settings">
            <CameraSettings media={media} />
          </DeviceMenu>
          <Round
            icon={media.cameraOn ? Video : VideoOff}
            label={media.cameraOn ? "Turn off camera" : "Turn on camera"}
            pressed={media.cameraOn}
            tone={media.cameraOn ? IDLE : OFF}
            onClick={media.toggleCamera}
            className="md:rounded-l-none"
          />
        </div>
        {canShare ? (
          <Round icon={MonitorUp} label={shareLabel} pressed={sharing} onClick={onShare} className="hidden sm:grid" />
        ) : null}
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" aria-label="Send a reaction" title="Send a reaction" className={cn(ROUND, IDLE, "hidden md:grid")}>
              <Smile className="h-5 w-5" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent side="top" sideOffset={12} className="w-auto rounded-full p-1.5">
            <ReactionRow onReact={onReact} />
          </PopoverContent>
        </Popover>
        <Round
          icon={Hand}
          label={handRaised ? "Lower hand" : "Raise hand"}
          pressed={handRaised}
          onClick={onRaiseHand}
          className="hidden min-[380px]:grid"
        />
        <Round
          icon={MessageSquare}
          label="Chat"
          pressed={panel === "chat"}
          badge={unread}
          onClick={() => onPanel("chat")}
          className="md:hidden"
        />
        <Round
          icon={Captions}
          label={captionsOn ? "Turn off captions" : "Turn on captions"}
          pressed={captionsOn}
          onClick={onCaptions}
          className="hidden md:grid"
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="More options" title="More options" className={cn(ROUND, IDLE)}>
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" sideOffset={12} className={MENU}>
            <div className="md:hidden">
              <div className="p-1">
                <ReactionRow onReact={onReact} />
              </div>
              <DropdownMenuSeparator />
              <MenuRow icon={Users} onSelect={() => onPanel("people")}>People</MenuRow>
              <MenuRow icon={NotebookPen} onSelect={() => onPanel("notes")}>Notes</MenuRow>
              {canShare ? (
                <MenuRow icon={MonitorUp} onSelect={onShare} className="sm:hidden">{shareLabel}</MenuRow>
              ) : null}
              <MenuRow icon={Hand} onSelect={onRaiseHand} className="min-[380px]:hidden">
                {handRaised ? "Lower hand" : "Raise hand"}
              </MenuRow>
              <MenuRow icon={Captions} onSelect={onCaptions}>
                {captionsOn ? "Turn off captions" : "Turn on captions"}
              </MenuRow>
              <DropdownMenuSeparator />
            </div>
            <DropdownMenuLabel className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Layout
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup value={layout} onValueChange={onLayout}>
              {LAYOUTS.map(([value, label]) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <MenuRow icon={recording ? Square : Circle} onSelect={onRecord}>
              {recording ? "Stop recording" : "Record the call"}
            </MenuRow>
            {document.pictureInPictureEnabled ? (
              <MenuRow icon={PictureInPicture2} onSelect={onPip}>Picture in picture</MenuRow>
            ) : null}
            {document.fullscreenEnabled ? (
              <MenuRow icon={fullscreen ? Minimize : Maximize} onSelect={onFullscreen}>
                {fullscreen ? "Exit full screen" : "Full screen"}
              </MenuRow>
            ) : null}
            <MenuRow icon={Copy} onSelect={onInvite}>Copy invite</MenuRow>
            <MenuRow icon={Keyboard} onSelect={onShortcuts}>Keyboard shortcuts</MenuRow>
            <div className="md:hidden">
              <DropdownMenuSeparator />
              <CameraSettings media={media} />
              <MicSettings media={media} />
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          onClick={onLeave}
          aria-label="Leave call"
          title="Leave call"
          className={cn("grid h-11 w-14 shrink-0 place-items-center rounded-full bg-[#dc362e] text-white transition-colors hover:bg-[#c02c25]", FOCUS)}
        >
          <PhoneOff className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="hidden shrink-0 items-center justify-end gap-1 md:flex lg:flex-1">
        <MeetingInfo title={title} roomId={roomId} onInvite={onInvite} className={cn(ROUND, "h-10 w-10 hover:bg-white/10")} />
        {[
          ["people", "People", Users],
          ["chat", "Chat", MessageSquare],
          ["notes", "Notes", NotebookPen],
        ].map(([key, label, icon]) => (
          <Round
            key={key}
            icon={icon}
            label={label}
            pressed={panel === key}
            tone={panel === key ? ACTIVE : "text-white hover:bg-white/10"}
            badge={key === "chat" ? unread : 0}
            onClick={() => onPanel(key)}
            className="h-10 w-10"
          />
        ))}
      </div>
    </footer>
  );
}
