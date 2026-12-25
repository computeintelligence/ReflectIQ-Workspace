import { Mark, mergeAttributes } from "@tiptap/react";

// A run of text in its own colour, with or without a highlight behind it. The
// toolbar's swatches write these attributes onto the highlighted words only, so
// the rest of the page keeps the document's own ink.
const InkStyle = Mark.create({
  name: "inkStyle",

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.style.color || null,
        renderHTML: (attributes) => (attributes.color ? { style: `color:${attributes.color}` } : {}),
      },
      highlight: {
        default: null,
        parseHTML: (element) => element.style.backgroundColor || null,
        renderHTML: (attributes) =>
          attributes.highlight ? { style: `background-color:${attributes.highlight};border-radius:2px` } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[style]",
        getAttrs: (element) => (element.style.color || element.style.backgroundColor ? null : false),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

export default InkStyle;