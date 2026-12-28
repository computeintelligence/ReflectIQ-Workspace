import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-6 w-6 text-[9.5px] rounded-lg",
  md: "h-7 w-7 text-[10.5px] rounded-lg",
  lg: "h-10 w-10 text-[13px] rounded-xl",
  xl: "h-14 w-14 text-base rounded-2xl",
};

function initialsFor(name) {
  const clean = String(name || "").trim();
  if (!clean) return "W";
  const parts = clean.split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]).join("").toUpperCase();
}

// The workspace's own picture: its logo once it has one, its initials until then.
export default function WorkspaceLogo({ workspace, name, size = "md", className }) {
  const label = workspace?.name || name || "";
  const logo = workspace?.logo_url;

  if (logo) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-line/70 dark:ring-white/15",
          SIZES[size],
          className,
        )}
      >
        <img src={logo} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-violet to-brand-blue font-semibold text-white",
        SIZES[size],
        className,
      )}
    >
      {initialsFor(label)}
    </span>
  );
}
