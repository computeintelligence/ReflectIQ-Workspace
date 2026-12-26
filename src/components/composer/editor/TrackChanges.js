import { Extension, Mark } from "@tiptap/react";
import { Plugin, TextSelection } from "@tiptap/pm/state";

const changeMark = (name, tag) =>
  Mark.create({
    name,
    inclusive: false,
    excludes: "",
    parseHTML: () => [{ tag: `${tag}[data-change]` }],
    renderHTML: () => [tag, { "data-change": name }, 0],
  });

export const Inserted = changeMark("inserted", "ins");
export const Deleted = changeMark("deleted", "del");

// Crosses words out instead of removing them. Words added while tracking was on
// were never part of the original, so those really go.
function strike(tr, from, to, schema) {
  const ranges = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return;
    ranges.push({ from: Math.max(from, pos), to: Math.min(to, pos + node.nodeSize), fresh: node.marks.some((mark) => mark.type === schema.marks.inserted) });
  });
  ranges.reverse().forEach((range) => (range.fresh ? tr.delete(range.from, range.to) : tr.addMark(range.from, range.to, schema.marks.deleted.create())));
}

// While tracking is on, typing, deleting and pasting are recorded as suggestions
// until they are accepted or rejected.
export const TrackChanges = Extension.create({
  name: "trackChanges",
  priority: 1000,
  addStorage: () => ({ on: false }),
  addProseMirrorPlugins() {
    const { storage } = this;

    const put = (view, from, to, slice) => {
      const { schema } = view.state;
      const tr = view.state.tr;
      if (from < to) strike(tr, from, to, schema);
      const at = tr.mapping.map(to);
      if (typeof slice === "string") {
        const marks = view.state.storedMarks || view.state.doc.resolve(from).marks();
        tr.insert(at, schema.text(slice, [...marks.filter((mark) => mark.type !== schema.marks.deleted && mark.type !== schema.marks.inserted), schema.marks.inserted.create()]));
        tr.setSelection(TextSelection.create(tr.doc, at + slice.length));
      } else {
        const before = tr.doc.content.size;
        tr.replaceRange(at, at, slice);
        const end = Math.min(tr.doc.content.size, at + tr.doc.content.size - before);
        tr.addMark(at, end, schema.marks.inserted.create());
        tr.setSelection(TextSelection.near(tr.doc.resolve(end), -1));
      }
      view.dispatch(tr.scrollIntoView());
      return true;
    };

    const remove = (view, back) => {
      const { selection, schema } = view.state;
      let { from, to } = selection;
      if (selection.node) return false;
      if (selection.empty) {
        const { $from } = selection;
        const near = back ? $from.nodeBefore : $from.nodeAfter;
        // Joining two paragraphs, and anything that is not text, is not tracked.
        if (!near?.isText) return false;
        const char = back ? [...near.text].pop() : [...near.text][0];
        if (back) from -= char.length;
        else to += char.length;
      }
      const tr = view.state.tr;
      strike(tr, from, to, schema);
      tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(back ? from : to)));
      view.dispatch(tr.scrollIntoView());
      return true;
    };

    return [
      new Plugin({
        props: {
          handleTextInput: (view, from, to, text) => (storage.on && view.editable ? put(view, from, to, text) : false),
          handlePaste: (view, _event, slice) => (storage.on && view.editable ? put(view, view.state.selection.from, view.state.selection.to, slice) : false),
          handleKeyDown: (view, event) => {
            if (!storage.on || !view.editable || !["Backspace", "Delete"].includes(event.key)) return false;
            return remove(view, event.key === "Backspace");
          },
        },
      }),
    ];
  },
});
