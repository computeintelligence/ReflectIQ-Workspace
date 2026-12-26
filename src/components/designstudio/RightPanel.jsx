import { Clapperboard, ImagePlus, Wand2, X } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { isImageProject } from "@/lib/studio/project";
import { Assistant, TextToImage, TextToVideo } from "@/components/designstudio/AiPanels";
import Inspector from "@/components/designstudio/Inspector";
import MagicPanel from "@/components/designstudio/MagicPanel";
import { Panel, TabStrip } from "@/components/designstudio/ui";

const TABS = [
  { id: "assistant", label: "Assistant", icon: AiMark },
  { id: "magic", label: "Picture", icon: Wand2 },
  { id: "image", label: "Image", icon: ImagePlus },
  { id: "video", label: "Video", icon: Clapperboard },
];

// The right-hand panel. Editing lives here on its own; every AI tool sits
// behind the ReflectIQ button in the top bar.
export default function RightPanel({ aiOpen, onCloseAi, magic, selectedId, tab, onTab, project, brand, selected, actions, textRef }) {
  const still = isImageProject(project);
  const tabs = still ? TABS.filter((item) => item.id !== "video") : TABS;
  const current = tabs.some((item) => item.id === tab) ? tab : "assistant";
  return (
    <Panel className="flex h-full min-h-0 w-full flex-col p-2.5">
      {aiOpen ? (
        <>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-[#141418]">
              <AiMark className="h-3.5 w-3.5 text-[#5a3de0]" aria-hidden="true" /> ReflectIQ
            </h2>
            <button type="button" aria-label="Close ReflectIQ" onClick={onCloseAi} className="rounded-md p-1 text-[#6f6f78] hover:bg-[#f3f3f5]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <TabStrip tabs={tabs} value={current} onChange={onTab} className="mb-3 [&_button]:px-2" />
          {current === "assistant" && <Assistant project={project} onAddText={actions.addCaption} />}
          {current === "magic" && <MagicPanel project={project} selectedId={selectedId} magic={magic} actions={actions} />}
          {current === "video" && <TextToVideo project={project} onRatio={actions.setRatio} onResult={actions.applyGenerated} />}
          {current === "image" && <TextToImage onAdd={actions.addGeneratedImage} />}
        </>
      ) : (
        <>
          <h2 className="mb-3 px-1 text-[13px] font-semibold text-[#141418]">Edit</h2>
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            <Inspector
              project={project}
              brand={brand}
              selected={selected}
              textRef={textRef}
              onPatch={actions.patch}
              onMark={actions.mark}
              onDuplicate={actions.duplicate}
              onDelete={actions.remove}
              onRatio={actions.setRatio}
              onBg={actions.setBackground}
              actions={actions}
            />
          </div>
        </>
      )}
    </Panel>
  );
}
