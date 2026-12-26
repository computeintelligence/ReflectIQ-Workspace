import { Node, ReactNodeViewRenderer } from "@tiptap/react";
import FigureView from "@/components/composer/editor/FigureView";
import { cleanFigure } from "@/lib/doc-figures";

// SmartArt, a chart or a drawing on the page: one block that carries the data it
// is drawn from. `storage.pen` holds the Draw tab's tool while one is in hand.
const FigureNode = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return { onPoint: null };
  },

  addStorage() {
    return { pen: null };
  },

  addAttributes() {
    return {
      kind: { default: "smartart", rendered: false },
      data: { default: null, rendered: false },
      width: { default: 100, rendered: false },
      align: { default: "center", rendered: false },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-figure]",
        getAttrs: (element) => {
          try {
            return cleanFigure(JSON.parse(element.getAttribute("data-figure"))) || false;
          } catch {
            return false;
          }
        },
      },
    ];
  },

  renderHTML({ node }) {
    return ["div", { "data-figure": JSON.stringify(node.attrs) }];
  },

  addNodeView() {
    const { storage } = this;
    return ReactNodeViewRenderer(FigureView, {
      // With a pen in hand the page must not start a drag or move the caret.
      stopEvent: ({ event }) => Boolean(storage.pen && event.target?.closest?.("[data-drawing]")) || Boolean(event.target?.closest?.("[data-handle]")),
    });
  },
});

export default FigureNode;
