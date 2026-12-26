import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingState({ rows = 3, label = "Loading" }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-24 w-full rounded-[20px]" />
      ))}
    </div>
  );
}