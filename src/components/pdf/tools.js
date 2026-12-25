import {
  ArrowUpRight, Calendar, Check, Circle, Dot, EraserIcon, Highlighter, ImagePlus, Minus, MousePointer2, PenLine, Pencil, Square, SquareX, Type, X,
} from "lucide-react";

export const TOOL_GROUPS = [
  [
    { id: "select", label: "Edit", icon: MousePointer2, hint: "Click any words to change them. Click a picture or drawing to move, resize or delete it." },
    { id: "text", label: "Text", icon: Type, hint: "Click where the new text goes." },
    { id: "image", label: "Picture", icon: ImagePlus, hint: "Click where the picture goes." },
  ],
  [
    { id: "sign", label: "Sign", icon: PenLine, hint: "Click where your signature goes." },
    { id: "date", label: "Date", icon: Calendar, hint: "Click to add today's date." },
    { id: "check", label: "Tick", icon: Check, hint: "Click a box to tick it." },
    { id: "cross", label: "Cross", icon: X, hint: "Click a box to cross it." },
    { id: "dot", label: "Dot", icon: Dot, hint: "Click a circle to fill it." },
  ],
  [
    { id: "highlight", label: "Highlight", icon: Highlighter, hint: "Drag across words to highlight them." },
    { id: "pen", label: "Draw", icon: Pencil, hint: "Draw on the page." },
    { id: "rect", label: "Box", icon: Square, hint: "Drag to draw a box." },
    { id: "ellipse", label: "Circle", icon: Circle, hint: "Drag to draw a circle." },
    { id: "line", label: "Line", icon: Minus, hint: "Drag to draw a line." },
    { id: "arrow", label: "Arrow", icon: ArrowUpRight, hint: "Drag towards what the arrow points at." },
  ],
  [
    { id: "whiteout", label: "White-out", icon: EraserIcon, hint: "Drag to cover part of the page. What is underneath stays in the file." },
    { id: "redact", label: "Redact", icon: SquareX, hint: "Drag to black out and permanently remove words and pictures from the file." },
  ],
];

export const TOOLS = Object.fromEntries(TOOL_GROUPS.flat().map((tool) => [tool.id, tool]));
export const DRAG_TOOLS = ["highlight", "rect", "ellipse", "line", "arrow", "whiteout", "redact"];
export const DRAWN = ["rect", "ellipse", "line", "arrow", "pen"];
export const INKS = ["#111827", "#1D4ED8", "#DC2626", "#047857", "#7C3AED", "#B45309", "#FFFFFF"];
export const MARKERS = ["#FFE45C", "#A7F3A0", "#A5D8FF", "#FFC2DD", "#FFCF99"];
