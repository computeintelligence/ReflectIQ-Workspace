import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { SHAPE_KINDS, shapeAttrs, shapeHtml } from "@/lib/shapes";
import { RibbonPanelTitle } from "../RibbonParts";

// The shape gallery, grouped the way the reference groups it: the shapes people
// reached for last, the basic ones, arrows, maths symbols, then the decorative
// families. Every tile is drawn the way the page will draw it.
const CATEGORIES = [
  { id: "recent", label: "Recently used", kinds: ["line", "arrow", "rect", "rounded", "pill", "callout", "triangle", "diamond", "star", "hexagon", "divider"] },
  { id: "basic", label: "Basic shapes", kinds: ["rect", "rounded", "pill", "triangle", "diamond", "hexagon", "star", "badge"] },
  { id: "arrows", label: "Figured arrows", kinds: ["arrow", "arrow-left", "double-arrow", "dashed-line", "dotted-line", "thick-rule"] },
  { id: "math", label: "Math", symbols: ["+", "−", "×", "÷", "=", "≠"] },
  { id: "charts", label: "Charts", kinds: ["rect", "diamond", "hexagon", "triangle", "pill"] },
  { id: "stars", label: "Stars & ribbons", kinds: ["star", "badge", "note"] },
  { id: "callouts", label: "Callouts", kinds: ["callout", "note"] },
];

function ShapeTile({ kind, onPick }) {
  const preview = shapeAttrs(kind);
  return (
    <DropdownMenuItem
      onSelect={() => onPick(kind)}
      className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-transparent p-0 focus:border-[#3572B0] focus:bg-[#EAF2FA]"
      title={SHAPE_KINDS.find((item) => item.id === kind)?.label || kind}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block h-[18px] w-[22px] overflow-hidden"
        dangerouslySetInnerHTML={{
          __html: shapeHtml({ ...preview, height: kind === "divider" ? 0 : 18, strokeWidth: Math.min(Number(preview.strokeWidth) || 2, 3) }),
        }}
      />
    </DropdownMenuItem>
  );
}

export default function ShapeMenu({ onPick, onSymbol }) {
  return (
    <div className="w-[268px] py-1">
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
