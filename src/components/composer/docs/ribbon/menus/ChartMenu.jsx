import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CHART_GROUPS, chartSvg } from "../ribbon-art";

// Insert › Chart: one row per chart family, with the variants beside it.
export default function ChartMenu({ onPick }) {
  return (
    <div className="w-[430px] py-1.5">
      {CHART_GROUPS.map((group) => (
        <div key={group.id} className="flex items-center gap-2 px-2 py-[3px]">
          <span className="w-[86px] shrink-0 text-[11px] text-[#333]">{group.label}</span>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: group.count }).map((_, index) => (
              <DropdownMenuItem
                key={index}
                onSelect={() => onPick(group.id)}
                className="flex h-[26px] w-[34px] items-center justify-center rounded-[2px] border border-transparent p-0 focus:border-[#3572B0] focus:bg-[#EAF2FA]"
                title={`${group.label} chart`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none block h-[24px] w-[32px] overflow-hidden"
                  dangerouslySetInnerHTML={{
                    __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="32" height="24">${chartSvg(group.id, index)}</svg>`,
                  }}
                />
              </DropdownMenuItem>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
