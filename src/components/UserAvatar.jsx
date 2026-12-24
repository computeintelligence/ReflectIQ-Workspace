import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-9 w-9 text-[0.7rem]",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
};

function initialsFor(user) {
  const name = user?.full_name?.trim();
  if (name) {
    const parts = name.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]).join("").toUpperCase();
  }
  return (user?.email?.[0] || "A").toUpperCase();
}

export default function UserAvatar({ user, size = "md", className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-violet to-brand-blue font-semibold text-white ring-2 ring-white/70 dark:ring-white/10",
        SIZES[size],
        className
      )}
    >
      {initialsFor(user)}
    </span>
  );
}