import { Node, mergeAttributes, ReactNodeViewRenderer } from "@tiptap/react";
import ShapeView from "@/components/composer/editor/ShapeView";

// A shape or rule on the page: one block of the document that carries its own
// styling, so it survives save, reload, print and export exactly as it was set.
const ShapeNode = Node.create({
  name: "shape",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      kind: { default: "rect" },
      fill: { default: "transparent" },
      stroke: { default: "#6d4aff" },
      strokeWidth: { default: 2 },
      dash: { default: "solid" },
      radius: { default: 12 },
      align: { default: "center" },
      label: { default: "" },
      height: { default: 72 },
      text: { default: "#1a1a1f" },
      clip: { default: "" },
      shadow: { default: false },
      width: { default: 0 },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-shape]",
        getAttrs: (element) => {
          try {
            return JSON.parse(element.getAttribute("data-shape") || "{}");
          } catch {
            return {};
          }
        },
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-shape": JSON.stringify(node.attrs), class: "doc-shape" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ShapeView);
  },
});

export default ShapeNode;