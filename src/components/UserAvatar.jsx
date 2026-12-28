import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-9 w-9 text-[0.7rem]",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
};

function initialsFor(name, user) {
  const label = name?.trim() || user?.full_name?.trim();
  if (label) {
    const parts = label.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]).join("").toUpperCase();
  }
  return (user?.email?.[0] || "A").toUpperCase();
}

// The profile icon: the workspace's logo once it has one, the person's initials
// until then.
export default function UserAvatar({ user, name, logoUrl, size = "md", className }) {
  if (logoUrl) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-2 ring-white/70 dark:ring-white/10",
          SIZES[size],
          className,
        )}
      >
        <img src={logoUrl} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue font-semibold text-white ring-2 ring-white/70 dark:ring-white/10",
        SIZES[size],
        className,
      )}
    >
      {initialsFor(name, user)}
    </span>
  );
}
