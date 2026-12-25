import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SHAPE_KINDS, shapeAttrs, shapeHtml } from "@/lib/shapes";
import { RibbonPanelTitle } from "../RibbonParts";

// The shape gallery, grouped the way the reference groups it: the shapes people
// reached for last, the basic ones, arrows, maths symbols, then the decorative
// families. Every tile is drawn the way the page will draw it.
const byGroup = (group) => SHAPE_KINDS.filter((item) => item.group === group).map((item) => item.id);
const CATEGORIES = [
  { id: "recent", label: "Recently used", kinds: ["line", "arrow", "rect", "rounded", "ellipse", "callout", "triangle", "diamond", "star5", "heart", "hexagon", "divider"] },
  { id: "lines", label: "Lines & arrows", kinds: byGroup("Lines") },
  { id: "basic", label: "Basic shapes", kinds: byGroup("Shapes") },
  { id: "poly", label: "Polygons", kinds: byGroup("Polygons") },
  { id: "block", label: "Block arrows", kinds: byGroup("Block arrows") },
  { id: "stars", label: "Stars & bursts", kinds: byGroup("Stars & bursts") },
  { id: "flow", label: "Flowchart", kinds: byGroup("Flowchart") },
  { id: "callouts", label: "Callouts", kinds: ["callout", "note", ...byGroup("Callouts")] },
  { id: "frames", label: "Frames & cards", kinds: byGroup("Frames & cards") },
  { id: "math", label: "Math", symbols: ["+", "−", "×", "÷", "=", "≠", "≈", "≤", "≥", "±", "√", "∞", "π", "Σ", "∫", "∆"] },
];

function ShapeTile({ kind, onPick }) {
  const preview = shapeAttrs(kind);
  return (
    <DropdownMenuItem
      onSelect={() => onPick(kind)}
      className="flex h-9 w-9 items-center justify-center rounded-md border border-transparent p-0 focus:border-[#2F5FB8] focus:bg-[#EAF0FB]"
      title={SHAPE_KINDS.find((item) => item.id === kind)?.label || kind}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block h-[20px] w-[26px] overflow-hidden"
        dangerouslySetInnerHTML={{
          __html: shapeHtml({ ...preview, height: kind === "divider" ? 0 : 20, strokeWidth: Math.min(Number(preview.strokeWidth) || 2, 3), label: "", compact: true }),
        }}
      />
    </DropdownMenuItem>
  );
}

export default function ShapeMenu({ onPick, onSymbol }) {
  return (
    <div className="max-h-[420px] w-[300px] overflow-y-auto py-1">
      {CATEGORIES.map((category) => (
        <div key={category.id} className="pb-1">
          <RibbonPanelTitle className="pb-1 pt-1 text-[11px] font-normal text-[#6B6B6B]">{category.label}</RibbonPanelTitle>
          <div className="flex flex-wrap gap-0.5 px-2">
            {category.symbols
              ? category.symbols.map((symbol) => (
                  <DropdownMenuItem
                    key={symbol}
                    onSelect={() => onSymbol(symbol)}
                    className="flex h-8 w-8 items-center justify-center rounded-[2px] text-[15px] text-[#333] focus:bg-[#EAF2FA]"
                  >
                    {symbol}
                  </DropdownMenuItem>
                ))
              : category.kinds.map((kind) => <ShapeTile key={kind} kind={kind} onPick={onPick} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
