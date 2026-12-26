import { useEffect, useState } from "react";
import { Extension, Mark, Node, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { TableCell, TableHeader } from "@tiptap/extension-table";
import { isLook } from "@/lib/doc-looks";
import { headingsOf } from "@/lib/doc-tools";

// Design, line spacing and reading direction that belong to one paragraph.
export const BlockStyle = Extension.create({
  name: "blockStyle",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          look: {
            default: null,
            parseHTML: (element) => (isLook(element.getAttribute("data-look")) ? element.getAttribute("data-look") : null),
            renderHTML: ({ look }) => (look ? { "data-look": look } : {}),
          },
          lineHeight: {
            default: null,
            parseHTML: (element) => Number(element.style.lineHeight) || null,
            renderHTML: ({ lineHeight }) => (lineHeight ? { style: `line-height:${lineHeight}` } : {}),
          },
          dir: {
            default: null,
            parseHTML: (element) => (element.getAttribute("dir") === "rtl" ? "rtl" : null),
            renderHTML: ({ dir }) => (dir ? { dir } : {}),
          },
          // A footnote's paragraph: which mark it belongs to, and its number.
          note: {
            default: null,
            parseHTML: (element) => element.getAttribute("data-note"),
            renderHTML: ({ note }) => (note ? { "data-note": note } : {}),
          },
          noteNumber: {
            default: null,
            parseHTML: (element) => Number(element.getAttribute("data-n")) || null,
            renderHTML: ({ noteNumber }) => (noteNumber ? { "data-n": noteNumber } : {}),
          },
        },
      },
    ];
  },
});

export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: "div[data-page-break]" }],
  renderHTML: () => ["div", { "data-page-break": "", class: "doc-page-break" }],
});

// The number in the text that points at a footnote.
export const NoteRef = Node.create({
  name: "noteRef",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      id: { default: "", parseHTML: (element) => element.getAttribute("data-note-ref"), renderHTML: ({ id }) => ({ "data-note-ref": id }) },
      number: { default: 1, parseHTML: (element) => Number(element.textContent) || 1, rendered: false },
    };
  },
  parseHTML: () => [{ tag: "sup[data-note-ref]", priority: 60 }],
  renderHTML: ({ node, HTMLAttributes }) => ["sup", HTMLAttributes, String(node.attrs.number)],
});

function TocView({ editor, selected }) {
  const [items, setItems] = useState(() => headingsOf(editor.state.doc));
  useEffect(() => {
    const read = () => setItems(headingsOf(editor.state.doc));
    read();
    editor.on("update", read);
    return () => editor.off("update", read);
  }, [editor]);
  return (
    <NodeViewWrapper as="div" className={`doc-toc${selected ? " ring-2 ring-brand-violet/50" : ""}`}>
      <p className="doc-toc-title">Contents</p>
      {!items.length && <p className="text-ink-muted">Headings you add will be listed here.</p>}
      {items.map((item) => (
        <button key={item.pos} type="button" style={{ paddingLeft: (item.level - 1) * 20 }} onClick={() => editor.chain().focus().setTextSelection(item.pos + 1).scrollIntoView().run()}>
          {item.text}
        </button>
      ))}
    </NodeViewWrapper>
  );
}

// The table of contents reads the headings itself, so it is never out of date.
export const Toc = Node.create({
  name: "toc",
  group: "block",
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: "div[data-toc]" }],
  renderHTML: () => ["div", { "data-toc": "" }],
  addNodeView: () => ReactNodeViewRenderer(TocView),
});

// A comment sits on the words it is about and carries its whole conversation.
export const CommentMark = Mark.create({
  name: "comment",
  inclusive: false,
  excludes: "",
  addAttributes() {
    return {
      id: { default: "", parseHTML: (element) => element.getAttribute("data-comment"), renderHTML: ({ id }) => ({ "data-comment": id }) },
      thread: {
        default: null,
        parseHTML: (element) => {
          try {
            return JSON.parse(element.getAttribute("data-thread"));
          } catch {
            return null;
          }
        },
        renderHTML: ({ thread }) => ({ "data-thread": JSON.stringify(thread), class: thread?.done ? "" : "doc-comment" }),
      },
    };
  },
  parseHTML: () => [{ tag: "span[data-comment]" }],
  renderHTML: ({ HTMLAttributes }) => ["span", HTMLAttributes, 0],
});

const cellFill = {
  fill: {
    default: null,
    parseHTML: (element) => element.style.backgroundColor || null,
    renderHTML: ({ fill }) => (fill ? { style: `background-color:${fill}` } : {}),
  },
};
export const FillCell = TableCell.extend({ addAttributes() { return { ...this.parent?.(), ...cellFill }; } });
export const FillHeader = TableHeader.extend({ addAttributes() { return { ...this.parent?.(), ...cellFill }; } });
