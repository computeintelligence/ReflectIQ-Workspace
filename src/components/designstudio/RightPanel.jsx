import { Bot, Clapperboard, ImagePlus, SlidersHorizontal } from "lucide-react";
import { isImageProject } from "@/lib/studio/project";
import { Assistant, TextToImage, TextToVideo } from "@/components/designstudio/AiPanels";
import Inspector from "@/components/designstudio/Inspector";
import { Panel, TabStrip } from "@/components/designstudio/ui";

const TABS = [
  { id: "assistant", label: "Assistant", icon: Bot },
  { id: "video", label: "Text to Video", icon: Clapperboard },
  { id: "image", label: "Text to Image", icon: ImagePlus },
  { id: "edit", label: "Edit", icon: SlidersHorizontal },
];

// The right-hand panel: AI tools and the inspector for whatever is selected.
export default function RightPanel({ tab, onTab, project, brand, selected, actions, textRef }) {
  const still = isImageProject(project);
  const tabs = still ? [TABS[3], TABS[2], TABS[0]] : TABS;
  return (
    <Panel className="flex h-full min-h-0 w-full flex-col p-2.5">
      <TabStrip tabs={tabs} value={tab} onChange={onTab} className="mb-3" />
      {tab === "assistant" && <Assistant project={project} onAddText={actions.addCaption} />}
      {tab === "video" && <TextToVideo project={project} onRatio={actions.setRatio} onResult={actions.applyGenerated} />}
      {tab === "image" && <TextToImage onAdd={actions.addGeneratedImage} />}
      {tab === "edit" && (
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
      )}
    </Panel>
  );
}
