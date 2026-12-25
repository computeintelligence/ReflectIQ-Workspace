import { useId, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/api/backend";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const INPUT =
  "h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-brand-violet/50 focus:ring-2 focus:ring-brand-violet/15";

export function Section({ title, icon: Icon, children, className }) {
  return (
    <section className={cn("space-y-3 border-b border-line px-4 py-4 last:border-0", className)}>
      {title && (
        <h3 className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
          {Icon && <Icon className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />}
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[12px] font-medium text-ink-muted">{label}</span>
      {children}
      {hint && <span className="block text-[11.5px] leading-snug text-ink-muted">{hint}</span>}
    </label>
  );
}

export function TextField({ label, hint, value, onChange, area, ...rest }) {
  const Tag = area ? "textarea" : "input";
  return (
    <Field label={label} hint={hint}>
      <Tag value={value ?? ""} onChange={(event) => onChange(event.target.value)} rows={area ? 3 : undefined} className={cn(INPUT, area && "h-auto resize-y py-2 leading-relaxed")} {...rest} />
    </Field>
  );
}

export function NumberField({ label, value, onChange, ...rest }) {
  return (
    <Field label={label}>
      <input type="number" value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))} className={INPUT} {...rest} />
    </Field>
  );
}

export function SelectField({ label, hint, value, onChange, options }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value ?? ""} onChange={(event) => onChange(event.target.value)} className={INPUT}>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </Field>
  );
}

export function Toggle({ label, hint, checked, onChange }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-muted">{hint}</span>}
      </label>
      <Switch id={id} checked={Boolean(checked)} onCheckedChange={onChange} />
    </div>
  );
}

export function Segmented({ label, value, onChange, options }) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-1.5">
      <span className="block text-[12px] font-medium text-ink-muted">{label}</span>
      <div className="grid gap-1 rounded-xl bg-canvas p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={value === option.id}
            onClick={() => onChange(option.id)}
            className={cn("h-8 rounded-lg px-1 text-[12px] font-semibold transition-colors", value === option.id ? "bg-surface text-ink shadow-soft" : "text-ink-muted hover:text-ink")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// A picture shown on the public form, so it lives at a public address.
export function PictureField({ label, value, onChange, small }) {
  const [busy, setBusy] = useState(false);
  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file.");
    if (file.size > 8 * 1024 * 1024) return toast.error("Choose an image under 8 MB.");
    setBusy(true);
    try {
      const { file_url } = await backend.integrations.Core.UploadPublicFile({ file });
      onChange(file_url);
    } catch (error) {
      toast.error(error?.message || "We couldn't upload that image.");
    } finally {
      setBusy(false);
    }
    return undefined;
  };
  return (
    <div className="space-y-1.5">
      {label && <span className="block text-[12px] font-medium text-ink-muted">{label}</span>}
      <div className={cn("relative overflow-hidden rounded-xl border border-dashed border-line bg-canvas transition-colors hover:border-brand-violet/50", small ? "h-12 w-16" : "h-24")}>
        {value && <img src={value} alt="" className="h-full w-full object-cover" />}
        <label className={cn("absolute inset-0 flex cursor-pointer items-center justify-center gap-1.5 text-[12px] font-medium text-ink-muted hover:text-ink", value && "opacity-0")}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
          <span className={small ? "sr-only" : ""}>{value ? "Replace image" : "Add an image"}</span>
          <input type="file" accept="image/*" onChange={pick} disabled={busy} className="sr-only" />
        </label>
        {value && (
          <button type="button" onClick={() => onChange("")} aria-label="Remove image" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-md bg-black/60 text-white">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
