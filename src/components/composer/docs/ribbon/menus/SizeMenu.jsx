import { DOC_PAGE_SIZES } from "@/lib/page-sizes";
import { RibbonPanelRow } from "../RibbonParts";

// Layout › Size: the sheet list, with the size in force ticked.
export default function SizeMenu({ value, onPick }) {
  return (
    <div className="w-[248px] py-1">
      {DOC_PAGE_SIZES.map((size) => (
        <RibbonPanelRow
          key={size.id}
          note={size.note}
          checked={size.id === value}
          onSelect={() => onPick(size.id)}
        >
          {size.label}
        </RibbonPanelRow>
      ))}
    </div>
  );
}
