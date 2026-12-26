import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Runs `make`, which builds and saves the PDF, and shows that it is working.
export default function PdfButton({ make, disabled = false, label = "Download PDF", short = false, className }) {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await make();
    } finally {
      setBusy(false);
    }
  };

  const Icon = busy ? Loader2 : FileDown;
  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || busy}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand-violet transition-colors hover:bg-brand-violet/10 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      <Icon className={cn("h-3.5 w-3.5", busy && "animate-spin")} aria-hidden="true" />
      {short ? "PDF" : "Download PDF"}
    </button>
  );
}
