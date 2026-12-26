import { Copy, CornerDownLeft } from "lucide-react";
import { toast } from "sonner";
import { ghost } from "@/components/slides/studio/ui";
import { cn } from "@/lib/utils";

export default function AnswerPanel({ text, onInsert }) {
  return (
    <div className="space-y-3 p-3">
      <p className="whitespace-pre-wrap leading-relaxed">{text}</p>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" className={cn(ghost, "px-1")} onClick={onInsert}><CornerDownLeft className="h-4 w-4" aria-hidden="true" />Insert</button>
        <button type="button" className={cn(ghost, "px-1")} onClick={() => navigator.clipboard.writeText(text).then(() => toast("Copied"), () => toast("Your browser blocked the clipboard"))}><Copy className="h-4 w-4" aria-hidden="true" />Copy</button>
      </div>
    </div>
  );
}
