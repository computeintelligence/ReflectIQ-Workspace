import { Extension, Mark, mergeAttributes } from "@tiptap/core";

// Superscript and subscript ride on the text as marks, so a reference number or
// a chemical formula keeps its position through a save and reload.
function scriptMark(name, tag) {
  return Mark.create({
    name,
    inclusive: false,
    parseHTML() {
      return [{ tag }];
    },
    renderHTML({ HTMLAttributes }) {
      return [tag, mergeAttributes(HTMLAttributes), 0];
    },
  });
}

export const Superscript = scriptMark("superscript", "sup");
export const Subscript = scriptMark("subscript", "sub");

// Paragraph indent: the level lives on the paragraph itself, so an indented
// block comes back indented when the document is opened again.
export const Indent = Extension.create({
  name: "indent",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => Number(element.getAttribute("data-indent")) || 0,
            renderHTML: (attributes) =>
              attributes.indent
                ? {
                    "data-indent": attributes.indent,
                    style: `margin-left:${Number(attributes.indent) * 24}px`,
                  }
                : {},
          },
        },
      },
    ];
  },
});
