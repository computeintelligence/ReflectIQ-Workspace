import { useState } from "react";
import { Monitor, RotateCcw, Smartphone } from "lucide-react";
import FormRenderer from "@/components/forms/FormRenderer";
import { lookOf } from "@/components/forms/form-schema";
import { scoreAnswers, visibleComponents } from "@/lib/forms/form-logic";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Try the form exactly as it will be answered. Nothing sent here is kept.
export default function PreviewDialog({ open, onOpenChange, schema, title, description }) {
  const [phone, setPhone] = useState(false);
  const [round, setRound] = useState(0);
  const tool = "grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-brand-violet aria-pressed:shadow-soft";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92svh] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl p-0">
        <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5 pr-12">
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-[14px] font-bold text-ink">Preview</DialogTitle>
            <DialogDescription className="truncate text-[12px] text-ink-muted">Conditions and checks work here. Answers aren't saved.</DialogDescription>
          </div>
          <div className="flex gap-1 rounded-xl bg-canvas p-1">
            <button type="button" aria-label="Computer" aria-pressed={!phone} onClick={() => setPhone(false)} className={tool}><Monitor className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" aria-label="Phone" aria-pressed={phone} onClick={() => setPhone(true)} className={tool}><Smartphone className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          <button type="button" aria-label="Start again" title="Start again" onClick={() => setRound((n) => n + 1)} className={tool}><RotateCcw className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6" style={{ background: lookOf(schema).backdrop }}>
          <div className={cn("mx-auto", phone ? "max-w-[375px]" : "max-w-2xl")}>
            <FormRenderer
              key={round}
              preview
              schema={schema}
              title={title}
              description={description}
              onUpload={async (_, file) => ({ uri: `preview/${file.name}` })}
              onSubmit={async (answers) => {
                const quiz = schema.settings?.quiz;
                return quiz?.on && quiz.showScore !== false ? scoreAnswers(visibleComponents(schema, answers), answers) : {};
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
