import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CHART_TYPES, chartSvg } from "@/lib/chartRender";

const THUMBS = Object.fromEntries(
  CHART_TYPES.map((type) => [type.id, chartSvg({ type: type.id, title: "", legend: false, labels: false })])
);

// Insert › Chart: a tile per chart family, each drawn by the same renderer the
// chart builder uses. Picking one opens the builder on that type.
export default function ChartMenu({ onPick }) {
  return (
    <div className="grid w-[340px] grid-cols-4 gap-1.5 p-2">
      {CHART_TYPES.map((type) => (
        <DropdownMenuItem
          key={type.id}
          onSelect={() => onPick(type.id)}
          className="flex h-auto flex-col items-center gap-1 rounded-lg border border-transparent p-1.5 focus:border-[#2F5FB8] focus:bg-[#EAF0FB]"
          title={`${type.label} chart`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none block w-full overflow-hidden rounded-md border border-[#E7E9EE] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: THUMBS[type.id] }}
          />
          <span className="text-[11px] font-medium text-[#1F2430]">{type.label}</span>
        </DropdownMenuItem>
      ))}
    </div>
  );
}
