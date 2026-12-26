// What the document toolbar can do beyond plain formatting. Every tool here is a
// change to the editor's own document, so undo, autosave and reopen all follow.
import { NodeSelection } from "@tiptap/pm/state";
import { newFigure } from "@/lib/doc-figures";
import { typograf } from "@/lib/deck/typograf";

const uid = () => Math.random().toString(36).slice(2, 10);
const isProse = (node) => node.type.name === "paragraph" || node.type.name === "heading";

export function headingsOf(doc) {
  const found = [];
  doc.descendants((node, pos) => {
    if (node.type.name === "heading" && node.textContent.trim()) found.push({ level: node.attrs.level, text: node.textContent.trim(), pos });
  });
  return found;
}

export function commentsOf(doc) {
  const found = new Map();
  doc.descendants((node, pos) => {
    node.marks.filter((mark) => mark.type.name === "comment" && mark.attrs.thread).forEach(({ attrs }) => {
      const now = found.get(attrs.id);
      if (now) { now.quote += node.text || ""; now.to = pos + node.nodeSize; }
      else found.set(attrs.id, { id: attrs.id, thread: attrs.thread, quote: node.text || "", from: pos, to: pos + node.nodeSize });
    });
  });
  return [...found.values()];
}

// The prose blocks AI and the plugins work on: those under the selection, or all.
function proseBlocks(editor, all = false) {
  const { doc, selection } = editor.state;
  const found = [];
  const visit = (node, pos) => {
    if (isProse(node) && node.textContent.trim()) found.push({ pos, text: node.textContent });
  };
  if (all || selection.empty) doc.descendants(visit);
  else doc.nodesBetween(selection.from, selection.to, visit);
  return found;
}

export function documentTools(editor) {
  const { view } = editor;
  const chain = () => editor.chain().focus();
  const marks = editor.schema.marks;

  const figureAt = () => {
    const { selection } = editor.state;
    return selection.node?.type.name === "figure" ? { node: selection.node, pos: selection.from } : null;
  };

  // Drops a block after the one the caret is in, never inside a sentence, and
  // leaves it selected so its own tools are already open.
  const placeBlock = (json, replace) => {
    const { state } = editor;
    const node = state.schema.nodeFromJSON(json);
    const tr = state.tr;
    let at;
    if (replace && !state.selection.empty) {
      const { $from, $to } = state.selection;
      at = $from.before(1);
      tr.replaceWith(at, $to.after(1), node);
    } else {
      const { $to } = state.selection;
      at = $to.depth ? $to.after(1) : state.selection.to;
      const first = $to.depth === 1 && $to.parent.type.name === "paragraph" && !$to.parent.content.size;
      if (first) { at = $to.before(1); tr.replaceWith(at, $to.after(1), node); }
      else tr.insert(at, node);
    }
    const end = at + node.nodeSize;
    if (end >= tr.doc.content.size) tr.insert(end, state.schema.nodes.paragraph.create());
    if (NodeSelection.isSelectable(node)) tr.setSelection(NodeSelection.create(tr.doc, at));
    view.dispatch(tr.scrollIntoView());
    view.focus();
  };

  const patchProse = (patch) => {
    const { state } = editor;
    const tr = state.tr;
    state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
      if (!isProse(node)) return;
      const next = typeof patch === "function" ? patch(node.attrs) : patch;
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...next });
    });
    if (!tr.docChanged) return false;
    view.dispatch(tr);
    return true;
  };

  const eachComment = (id, change) => {
    const { state } = editor;
    const tr = state.tr;
    state.doc.descendants((node, pos) => {
      const mark = node.marks.find((item) => item.type === marks.comment && item.attrs.id === id);
      if (!mark) return;
      tr.removeMark(pos, pos + node.nodeSize, mark);
      const thread = change(mark.attrs.thread);
      if (thread) tr.addMark(pos, pos + node.nodeSize, marks.comment.create({ id, thread }));
    });
    if (tr.docChanged) view.dispatch(tr);
  };

  // Numbers the footnote marks in reading order and lines their notes up to
  // match. A note whose mark was deleted leaves with it.
  const numberNotes = (tr) => {
    const order = [];
    const notes = [];
    tr.doc.descendants((node, pos) => {
      if (node.type.name === "noteRef") order.push({ id: node.attrs.id, pos });
      if (node.attrs.note) notes.push({ node, pos });
    });
    order.forEach(({ id, pos }, i) => tr.setNodeMarkup(pos, undefined, { id, number: i + 1 }));
    const sorted = order.map(({ id }, i) => {
      const note = notes.find((item) => item.node.attrs.note === id)?.node;
      return editor.schema.nodes.paragraph.create({ ...(note?.attrs || { look: "footnote", note: id }), noteNumber: i + 1 }, note?.content);
    });
    notes.reverse().forEach(({ node, pos }) => tr.delete(pos, pos + node.nodeSize));
    tr.insert(tr.doc.content.size, sorted);
    return tr;
  };

  return {
    insertBlock: (json) => placeBlock(json),

    /* figures */
    insertSmartArt: (layout) => {
      const { selection, doc } = editor.state;
      const lines = selection.empty ? [] : doc.textBetween(selection.from, selection.to, "\n").split("\n").map((line) => line.trim()).filter(Boolean);
      // Selected lines become the diagram's points, the way a list converts.
      const convert = lines.length > 1 && lines.length <= 12;
      placeBlock({ type: "figure", attrs: newFigure.smartart(layout, convert ? lines : []) }, convert);
    },
    insertChart: (data) => placeBlock({ type: "figure", attrs: newFigure.chart(data) }),
    figureUpdate: (patch) => {
      const now = figureAt();
      if (!now) return false;
      const tr = editor.state.tr.setNodeMarkup(now.pos, undefined, { ...now.node.attrs, ...patch });
      view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, now.pos)));
      return true;
    },
    figureMove: (by) => {
      const { state } = editor;
      const now = figureAt();
      if (!now) return;
      const $pos = state.doc.resolve(now.pos);
      const sibling = by < 0 ? $pos.nodeBefore : state.doc.resolve(now.pos + 1).nodeAfter;
      if (!sibling) return;
      const tr = state.tr.delete(now.pos, now.pos + 1);
      const at = by < 0 ? now.pos - sibling.nodeSize : now.pos + sibling.nodeSize;
      tr.insert(at, now.node);
      view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, at)).scrollIntoView());
    },
    figureDuplicate: () => {
      const now = figureAt();
      if (now) placeBlock(now.node.toJSON());
    },
    figureDelete: () => figureAt() && chain().deleteSelection().run(),
    // The Draw tab's pen. Picking one up with no drawing selected starts one.
    pen: (pen) => {
      editor.storage.figure.pen = pen;
      if (pen && pen.tool !== "eraser" && figureAt()?.node.attrs.kind !== "drawing") placeBlock({ type: "figure", attrs: newFigure.drawing() });
    },

    figure: () => figureAt()?.node.attrs,

    /* paragraphs */
    setLook: (look) => patchProse({ look }),
    checklist: () => chain().toggleTaskList().run(),
    look: (name, sample) => {
      const { selection } = editor.state;
      const { parent } = selection.$from;
      if (sample && selection.empty && isProse(parent) && parent.content.size && parent.attrs.look !== name) {
        placeBlock({ type: "paragraph", attrs: { look: name }, content: [{ type: "text", text: sample }] });
        return true;
      }
      if (sample && isProse(parent) && !parent.content.size) chain().insertContent(sample).run();
      return patchProse((attrs) => ({ look: name === attrs.look ? null : name }));
    },
    lineHeight: (value) => !editor.state.selection.empty && patchProse({ lineHeight: value }),
    direction: () => patchProse((attrs) => ({ dir: attrs.dir === "rtl" ? null : "rtl" })),
    pageBreak: () => {
      placeBlock({ type: "pageBreak" });
      chain().setTextSelection(Math.min(editor.state.doc.content.size - 1, editor.state.selection.to + 1)).run();
    },
    toc: () => {
      let has = false;
      editor.state.doc.descendants((node) => { has = has || node.type.name === "toc"; });
      if (has) return false;
      placeBlock({ type: "toc" });
      return true;
    },

    /* references */
    footnote: () => {
      const id = uid();
      const { state } = editor;
      const at = state.selection.to;
      if (!state.doc.resolve(at).parent.inlineContent) return false;
      const tr = state.tr.insert(at, state.schema.nodes.noteRef.create({ id }));
      numberNotes(tr);
      view.dispatch(tr);
      let spot = null;
      editor.state.doc.descendants((node, pos) => { if (node.attrs.note === id) spot = pos + 1; });
      if (spot !== null) chain().setTextSelection(spot).scrollIntoView().run();
      return true;
    },
    updateNotes: () => view.dispatch(numberNotes(editor.state.tr)),
    caption: (kind) => {
      let count = 1;
      editor.state.doc.descendants((node) => { if (node.attrs.look === "caption" && node.textContent.startsWith(`${kind} `)) count += 1; });
      placeBlock({ type: "paragraph", attrs: { look: "caption" }, content: [{ type: "text", text: `${kind} ${count}. Describe it here` }] });
    },
    targets: () => {
      const found = headingsOf(editor.state.doc).map(({ text }) => text);
      editor.state.doc.descendants((node) => { if (node.attrs.look === "caption") found.push(node.textContent.trim()); });
      return [...new Set(found.filter(Boolean))];
    },
    crossRef: (text) => chain().setTextSelection(editor.state.selection.to).insertContent([{ type: "text", text: " " }, { type: "text", text: text.split(". ")[0].slice(0, 80), marks: [{ type: "link", attrs: { href: `#${encodeURIComponent(text)}` } }] }, { type: "text", text: " " }]).run(),
    jumpToText: (text) => {
      let spot = null;
      editor.state.doc.descendants((node, pos) => { if (spot === null && isProse(node) && node.textContent.trim() === text) spot = pos + 1; });
      if (spot !== null) chain().setTextSelection(spot).scrollIntoView().run();
    },

    // Puts "(Author, Year)" at the caret and files the source, in alphabetical
    // order, under a Bibliography heading at the end.
    cite: ({ author, year, title, source }) => {
      chain().setTextSelection(editor.state.selection.to).insertContent(` (${author}, ${year})`).run();
      const { state } = editor;
      const { nodes } = state.schema;
      const entry = nodes.paragraph.create({ textAlign: "left" }, [
        state.schema.text(`${author} (${year}). `),
        ...(title ? [state.schema.text(title, [marks.italic.create()]), state.schema.text(source ? `. ${source}.` : ".")] : [state.schema.text(source ? `${source}.` : " ")]),
      ]);
      let from = null;
      let at = null;
      let end = state.doc.content.size;
      let have = false;
      state.doc.forEach((node, pos) => {
        if (node.attrs.note) { end = Math.min(end, pos); return; }
        if (node.type.name === "heading") {
          if (from !== null && at === null) at = pos;
          if (node.textContent.trim() === "Bibliography") from = pos + node.nodeSize;
        } else if (from !== null && at === null && node.textContent) {
          if (node.textContent === entry.textContent) have = true;
          if (node.textContent.localeCompare(entry.textContent) > 0) at = pos;
        }
      });
      if (have) return;
      const added = from === null ? [nodes.heading.create({ level: 2 }, state.schema.text("Bibliography")), entry] : entry;
      view.dispatch(state.tr.insert(from === null ? end : Math.min(at ?? end, end), added));
    },

    /* comments */
    comments: () => commentsOf(editor.state.doc),
    addComment: (thread) => {
      const { selection } = editor.state;
      if (selection.empty || selection.node) return null;
      const id = uid();
      chain().setMark("comment", { id, thread }).run();
      return id;
    },
    commentUpdate: (id, change) => eachComment(id, change),
    commentJump: (id) => {
      const found = commentsOf(editor.state.doc).find((item) => item.id === id);
      if (found) chain().setTextSelection({ from: found.from, to: found.to }).scrollIntoView().run();
    },

    /* tracked changes */
    setTracking: (on) => { editor.storage.trackChanges.on = Boolean(on); },
    // Settles suggestions under the selection, or all of them.
    settle: (accept, all) => {
      const { state } = editor;
      const range = all || state.selection.empty ? { from: 0, to: state.doc.content.size } : state.selection;
      const tr = state.tr;
      const found = [];
      state.doc.nodesBetween(range.from, range.to, (node, pos) => {
        const type = node.marks.find((mark) => mark.type === marks.inserted || mark.type === marks.deleted)?.type;
        if (type) found.push({ from: Math.max(range.from, pos), to: Math.min(range.to, pos + node.nodeSize), type });
      });
      found.reverse().forEach(({ from, to, type }) => {
        if ((type === marks.inserted) === accept) tr.removeMark(from, to, type);
        else tr.delete(from, to);
      });
      if (found.length) view.dispatch(tr);
      return found.length;
    },

    /* tables */
    table: (action, value) => {
      const run = {
        rowBefore: () => chain().addRowBefore().run(),
        colBefore: () => chain().addColumnBefore().run(),
        merge: () => chain().mergeOrSplit().run(),
        fill: () => chain().setCellAttribute("fill", value).run(),
        style: () => chain().updateAttributes("table", { tableStyle: value }).run(),
      };
      return run[action]?.();
    },
    // The picture stays selected, so one change can follow another. The focus is
    // left alone, because a description is typed in the bar above the page.
    imageUpdate: (patch) => {
      const { selection, tr } = editor.state;
      if (selection.node?.type.name !== "image") return false;
      tr.setNodeMarkup(selection.from, undefined, { ...selection.node.attrs, ...patch });
      view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, selection.from)));
      return true;
    },

    /* AI and plugins */
    blocks: () => proseBlocks(editor).map((block, i) => ({ key: String(i), ...block })),
    // Puts reworked words back where they came from. A paragraph that changed
    // in the meantime is left alone.
    applyBlocks: (sent, answers) => {
      const words = new Map(answers.map((item) => [item.key, item.text]));
      const now = proseBlocks(editor, true);
      const tr = editor.state.tr;
      const todo = [];
      sent.forEach((item) => {
        const next = words.get(item.key)?.replace(/\s*\n+\s*/g, " ").trim();
        const at = now.findIndex((block) => block.text === item.text && block.pos >= (todo.at(-1)?.pos ?? -1));
        if (next && next !== item.text && at !== -1) todo.push({ pos: now.splice(at, 1)[0].pos, next });
      });
      todo.reverse().forEach(({ pos, next }) => {
        const node = tr.doc.nodeAt(pos);
        // Pictures and footnote numbers inside the paragraph stay with it.
        const kept = [];
        node.forEach((child) => { if (!child.isText && child.type.name !== "hardBreak") kept.push(child); });
        const look = node.firstChild?.isText ? node.firstChild.marks.filter((mark) => ["fontStyle", "inkStyle"].includes(mark.type.name)) : [];
        tr.replaceWith(pos + 1, pos + 1 + node.content.size, [editor.schema.text(next, look), ...kept]);
      });
      if (todo.length) view.dispatch(tr);
      return todo.length;
    },
    typograf: () => {
      const { state } = editor;
      const tr = state.tr;
      const found = [];
      state.doc.descendants((node, pos) => {
        if (node.type.name === "codeBlock") return false;
        if (node.isText && !node.marks.some((mark) => mark.type.name === "code") && typograf(node.text) !== node.text) found.push({ node, pos });
        return true;
      });
      found.reverse().forEach(({ node, pos }) => tr.replaceWith(pos, pos + node.nodeSize, state.schema.text(typograf(node.text), node.marks)));
      if (found.length) view.dispatch(tr);
      return found.length;
    },
    // The page as plain text with a way back from an offset to the page.
    plain: () => {
      let text = "";
      const spots = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.isText) { spots.push({ at: text.length, pos, size: node.text.length }); text += node.text; }
        else if (node.isTextblock && text) text += "\n\n";
      });
      return { text, spots };
    },
    replaceAt: (from, to, was, next) => {
      if (editor.state.doc.textBetween(from, to) !== was) return false;
      view.dispatch(next ? editor.state.tr.insertText(next, from, to) : editor.state.tr.delete(from, to));
      return true;
    },
    html: () => editor.getHTML(),
    json: () => editor.getJSON(),
    headings: () => headingsOf(editor.state.doc),

    // Rich copy and paste, so formatting and figures travel with the words.
    clipboard: (command) => {
      view.focus();
      return document.execCommand(command);
    },
    paste: async () => {
      const [item] = await navigator.clipboard.read();
      const type = item && ["text/html", "text/plain"].find((name) => item.types.includes(name));
      if (!type) return false;
      const words = await (await item.getType(type)).text();
      if (!words) return false;
      view.focus();
      return type === "text/html" ? view.pasteHTML(words) : view.pasteText(words);
    },
  };
}
