import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Clapperboard,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Crop,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Layers,
  Lock,
  LockOpen,
  Replace,
  Trash2,
  Type,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ORDER = [
  ["front", "Bring to front", ArrowUpToLine],
  ["up", "Bring forward", ArrowUp],
  ["down", "Send backward", ArrowDown],
  ["back", "Send to back", ArrowDownToLine],
];

const ALIGN = [
  ["left", "Left", AlignStartVertical],
  ["center", "Centre", AlignCenterVertical],
  ["right", "Right", AlignEndVertical],
  ["top", "Top", AlignStartHorizontal],
  ["middle", "Middle", AlignCenterHorizontal],
  ["bottom", "Bottom", AlignEndHorizontal],
];

function Item({ icon: Icon, children, ...props }) {
  return (
    <DropdownMenuItem {...props}>
      <Icon className="mr-2 h-4 w-4" aria-hidden="true" /> {children}
    </DropdownMenuItem>
  );
}

// The "more options" menu of a canvas element, opened at a point on screen.
// `menu` is { x, y, clip } — `clip` is null for a right-click on empty canvas.
export default function ElementMenu({ menu, onClose, api }) {
  if (!menu) return null;
  const { clip } = menu;
  const locked = Boolean(clip?.locked);
  const picture = clip?.type === "image";
  const video = clip?.type === "video";

  return (
    <DropdownMenu open modal={false} onOpenChange={(open) => !open && onClose()}>
      <DropdownMenuTrigger asChild>
        <span aria-hidden="true" className="fixed h-0 w-0" style={{ left: menu.x, top: menu.y }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[80vh] w-52 overflow-y-auto" onCloseAutoFocus={(event) => event.preventDefault()}>
        {clip && video && (
          <Item icon={Clapperboard} onSelect={() => api.editAsVideo(clip.id)}>
            Edit as video
          </Item>
        )}
        {clip?.type === "text" && (
          <Item icon={Type} onSelect={() => api.editText(clip.id)} disabled={locked}>
            Edit text
          </Item>
        )}
        {clip && (picture || video) && (
          <>
            <Item icon={Replace} onSelect={() => api.replace(clip)} disabled={locked}>
              Replace {picture ? "image" : "video"}
            </Item>
            <Item icon={ImageIcon} onSelect={() => api.asBackground(clip.id)} disabled={locked}>
              Set as background
            </Item>
            <Item icon={Crop} onSelect={() => api.fit(clip)} disabled={locked}>
              {clip.fit === "contain" ? "Crop to fill" : "Fit without cropping"}
            </Item>
          </>
        )}
        {clip && picture && api.still && (
          <Item icon={Crop} onSelect={() => api.crop(clip.id)} disabled={locked}>
            Adjust crop
          </Item>
        )}
        {clip && picture && (
          <Item icon={Eraser} onSelect={() => api.removeBg(clip.id)} disabled={locked || api.busy}>
            Remove background
          </Item>
        )}
        {clip && <DropdownMenuSeparator />}
        {clip && (
          <Item icon={Copy} onSelect={() => api.copy(clip)}>
            Copy
          </Item>
        )}
        <Item icon={ClipboardPaste} onSelect={api.paste} disabled={!api.canPaste}>
          Paste
        </Item>
        {clip && (
          <>
            <Item icon={CopyPlus} onSelect={() => api.duplicate(clip.id)} disabled={locked}>
              Duplicate
            </Item>
            <Item icon={Trash2} onSelect={() => api.remove(clip.id)} disabled={locked}>
              Delete
            </Item>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger disabled={locked}>
                <Layers className="mr-2 h-4 w-4" aria-hidden="true" /> Layer
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {ORDER.map(([where, label, icon]) => (
                  <Item key={where} icon={icon} onSelect={() => api.reorder(clip.id, where)} disabled={!api.canReorder(clip.id, where)}>
                    {label}
                  </Item>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger disabled={locked}>
                <AlignCenterVertical className="mr-2 h-4 w-4" aria-hidden="true" /> Align to page
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {ALIGN.map(([where, label, icon]) => (
                  <Item key={where} icon={icon} onSelect={() => api.align(clip, where)}>
                    {label}
                  </Item>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            {picture && (
              <>
                <Item icon={FlipHorizontal2} onSelect={() => api.flip(clip, "flipX")} disabled={locked}>
                  Flip horizontally
                </Item>
                <Item icon={FlipVertical2} onSelect={() => api.flip(clip, "flipY")} disabled={locked}>
                  Flip vertically
                </Item>
              </>
            )}
            <Item icon={locked ? LockOpen : Lock} onSelect={() => api.toggleLock(clip.id)}>
              {locked ? "Unlock" : "Lock"}
              {!api.still && " lane"}
            </Item>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
