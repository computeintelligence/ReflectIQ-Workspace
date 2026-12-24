import { Mark, mergeAttributes } from "@tiptap/react";

// A run of text in its own typeface and size. The toolbar's font and size
// pickers write these two attributes onto the highlighted words only, so the
// rest of the page keeps the document's own type.
const FontStyle = Mark.create({
  name: "fontStyle",

  addAttributes() {
    return {
      fontFamily: {
        default: null,
        parseHTML: (element) => element.style.fontFamily || null,
        renderHTML: (attributes) =>
          attributes.fontFamily ? { style: `font-family:${attributes.fontFamily}` } : {},
      },
      fontSize: {
        default: null,
        parseHTML: (element) => element.style.fontSize || null,
        renderHTML: (attributes) =>
          attributes.fontSize ? { style: `font-size:${attributes.fontSize}` } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[style]",
        getAttrs: (element) =>
          element.style.fontFamily || element.style.fontSize ? null : false,
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

export default FontStyle;