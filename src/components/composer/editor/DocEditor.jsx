import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableRow } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import StyledTable from "@/components/composer/editor/StyledTable";
import ResizableImage from "@/components/composer/editor/ResizableImage";
import FontStyle from "@/components/composer/editor/FontStyle";
import InkStyle from "@/components/composer/editor/InkStyle";
import ShapeNode from "@/components/composer/editor/ShapeNode";
import ProofMarks, { proofKey } from "@/components/composer/editor/ProofMarks";
import { Indent, Subscript, Superscript } from "@/components/composer/editor/ScriptMarks";
import FigureNode from "@/components/composer/editor/FigureNode";
import { BlockStyle, CommentMark, FillCell, FillHeader, NoteRef, PageBreak, Toc } from "@/components/composer/editor/PageBlocks";
import { Deleted, Inserted, TrackChanges } from "@/components/composer/editor/TrackChanges";
import { commentsOf, documentTools } from "@/lib/doc-tools";
import { LOOK_CSS } from "@/lib/doc-looks";
import TextAlign from "@tiptap/extension-text-align";
import { Fragment } from "@tiptap/pm/model";
import { shapeAttrs } from "@/lib/shapes";
import { docToMd, resolveDoc } from "@/lib/doc-model";
import { buildMatcher, matchesWhole } from "@/lib/find";
import { DOCS_FONTS, fontStack } from "@/lib/docs-editor";

// What the toolbar needs to know about the caret: the marks around it, the type
// of the highlighted words, which paragraph style it sits in, and whether a
// picture or a table is under it — so a button can look pressed, a picker
// honest, and the picture and table actions appear when they apply.
function readState(editor) {
  if (!editor) return {};
  const level = editor.isActive("heading") ? editor.getAttributes("heading").level : null;
  const type = editor.getAttributes("fontStyle");
  const ink = editor.getAttributes("inkStyle");
  const { selection } = editor.state;

  let media = null;
  if (selection.node?.type.name === "image") {
    media = {
      kind: "image",
      width: selection.node.attrs.width || null,
      align: selection.node.attrs.align || "left",
      wrap: selection.node.attrs.wrap || null,
      src: selection.node.attrs.src,
      alt: selection.node.attrs.alt || "",
    };
  } else {
    const { $from } = selection;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      if ($from.node(depth).type.name === "table") {
        media = { kind: "table", style: $from.node(depth).attrs.tableStyle };
        break;
      }
    }
  }

  const block = selection.$from.parent.attrs;
  const shapeNow = editor.isActive("shape") ? editor.getAttributes("shape") : null;
  const textAlign =
    editor.getAttributes("paragraph").textAlign || editor.getAttributes("heading").textAlign || "left";

  return {
    align: shapeNow?.align || media?.align || textAlign,
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    underline: editor.isActive("underline"),
    superscript: editor.isActive("superscript"),
    subscript: editor.isActive("subscript"),
    strike: editor.isActive("strike"),
    code: editor.isActive("code"),
    style: level ? `h${level}` : editor.isActive("blockquote") ? "quote" : "normal",
    font: DOCS_FONTS.find((font) => font.stack === type.fontFamily)?.id || null,
    size: Number.parseInt(type.fontSize, 10) || null,
    color: ink.color || null,
    highlight: ink.highlight || null,
    media,
    shape: shapeNow,
    figure: selection.node?.type.name === "figure" ? selection.node.attrs : null,
    look: block.look || null,
    lineHeight: block.lineHeight || null,
    rtl: block.dir === "rtl",
    comments: commentsOf(editor.state.doc),
    comment: editor.isActive("comment") ? editor.getAttributes("comment").id : null,
    // What the author has highlighted, so the AI tools can work on that alone.
    selected: !selection.empty,
    selectionText: selection.empty
      ? ""
      : editor.state.doc.textBetween(selection.from, selection.to, "\n", " ").slice(0, 4000),
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  };
}

// The writing surface. A structured editor holds the page, so formatting, lists,
// tables and pictures are commands on the document rather than text the page has
// to re-read. Every change is handed back as Markdown, which is what the saved
// document, its exports and the word counts are built from.
export default function DocEditor({
  content,
  initialDoc,
  json,
  prefs,
  placeholder,
  commandRef,
  onDocChange,
  onStateChange,
  paintArmed,
  onPaintDone,
  onShortcut,
  issues,
  onPickIssue,
  onPoint,
}) {
  // The document the page opens with: the saved structure when it still matches
  // the chapter, otherwise the chapter converted fresh.
  const [startingDoc] = useState(() => resolveDoc(content || "", initialDoc));
  const lastEmitted = useRef(String(content || ""));
  const paintRecipe = useRef(null);
  const stateKey = useRef("");
  const shortcut = useRef(onShortcut);
  const report = useRef(onStateChange);
  const emitDoc = useRef(onDocChange);
  const donePaint = useRef(onPaintDone);
  const pickIssue = useRef(onPickIssue);
  const pickPoint = useRef(onPoint);

  shortcut.current = onShortcut;
  report.current = onStateChange;
  emitDoc.current = onDocChange;
  donePaint.current = onPaintDone;
  pickIssue.current = onPickIssue;
  pickPoint.current = onPoint;

  function pushState(instance) {
    if (!instance) return;
    const next = readState(instance);
    const key = JSON.stringify(next);
    if (key === stateKey.current) return;
    stateKey.current = key;
    report.current?.(next);
  }

  function applyPaint(instance) {
    const recipe = paintRecipe.current;
    if (!recipe || !recipe.length || instance.state.selection.empty) return;
    paintRecipe.current = null;
    const chain = instance.chain().focus().unsetAllMarks();
    recipe.forEach((mark) => chain.setMark(mark.type, mark.attrs));
    chain.run();
    donePaint.current?.();
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
        },
      }),
      StyledTable,
      TableRow,
      FillHeader,
      FillCell,
      ResizableImage,
      ShapeNode,
      FigureNode.configure({ onPoint: (index) => pickPoint.current?.(index) }),
      TaskList,
      TaskItem.configure({ nested: true }),
      BlockStyle,
      PageBreak,
      Toc,
      NoteRef,
      CommentMark,
      Inserted,
      Deleted,
      TrackChanges,
      TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right", "justify"] }),
      Superscript,
      Subscript,
      Indent,
      FontStyle,
      InkStyle,
      ProofMarks.configure({ onPick: (issue, event) => pickIssue.current?.(issue, event) }),
      Placeholder.configure({ placeholder: placeholder || "Start writing…" }),
    ],
    content: startingDoc,
    editable: !prefs?.protected,
    editorProps: {
      attributes: { class: "doc-surface doc-prose", spellcheck: "true", "aria-label": "Chapter text" },
      // A cross-reference is a link into this page, so a click follows it.
      handleClick: (_view, _pos, event) => {
        const href = event.target.closest?.("a[href^='#']")?.getAttribute("href");
        if (!href) return false;
        event.preventDefault();
        commandRef?.current?.jumpToText(decodeURIComponent(href.slice(1)));
        return true;
      },
      handleKeyDown: (view, event) => {
        if (!(event.metaKey || event.ctrlKey)) return false;
        const key = event.key.toLowerCase();
        if (key === "s" || key === "f" || key === "k" || key === "o") {
          event.preventDefault();
          shortcut.current?.(key);
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor: instance }) => pushState(instance),
    onTransaction: ({ editor: instance }) => pushState(instance),
    onSelectionUpdate: ({ editor: instance }) => {
      pushState(instance);
      if (paintRecipe.current) setTimeout(() => applyPaint(instance), 0);
    },
    onUpdate: ({ editor: instance }) => {
      const json = instance.getJSON();
      const markdown = docToMd(json);
      lastEmitted.current = markdown;
      emitDoc.current?.(markdown, json);
    },
  });

  // A chapter that changed outside the page — an AI rewrite, a restored version,
  // an upload — replaces what is on the page. Typing never comes through here.
  useEffect(() => {
    if (!editor) return;
    const incoming = String(content || "");
    if (incoming === lastEmitted.current) return;
    lastEmitted.current = incoming;
    editor.commands.setContent(resolveDoc(incoming, json), { emitUpdate: false });
  }, [content, json, editor]);

  useEffect(() => {
    if (!paintArmed) paintRecipe.current = null;
  }, [paintArmed]);

  // A protected document is read-only until the author takes the protection off.
  useEffect(() => {
    if (editor) editor.setEditable(!prefs?.protected);
  }, [editor, prefs?.protected]);

  useEffect(() => {
    if (editor) editor.storage.trackChanges.on = Boolean(prefs?.trackChanges);
  }, [editor, prefs?.trackChanges]);

  // The proofreading bot's highlights, kept in step with what it last found.
  useEffect(() => {
    if (!editor) return;
    editor.commands.setProofIssues(issues || []);
  }, [editor, issues]);

  const api = useMemo(() => {
  if (!editor) return null;
  const chain = () => editor.chain().focus();

  // Where an issue's words sit right now: its own highlight when it still has
  // one, otherwise the first matching phrase on the page.
  const issueRange = (issue) => {
    const set = proofKey.getState(editor.state)?.decorations;
    const hit = set?.find().find((deco) => deco.spec?.issue === issue);
    if (hit) return { from: hit.from, to: hit.to };

    const quote = String(issue?.original || "").trim().toLowerCase();
    if (quote.length < 2) return null;

    let found = null;
    editor.state.doc.descendants((node, pos) => {
      if (found) return false;
      if (!node.isText || !node.text) return true;
      const at = node.text.toLowerCase().indexOf(quote);
      if (at !== -1) found = { from: pos + at, to: pos + at + quote.length };
      return !found;
    });
    return found;
  };

  // A shape's attributes are set on the node itself, so its size, fill and
  // alignment land on the shape the author has selected, wherever the caret is.
  const updateShape = (patch) => {
    const { state, view } = editor;
    const { from, to } = state.selection;
    let found = null;

    state.doc.nodesBetween(from, to, (node, pos) => {
      if (found) return false;
      if (node.type.name === "shape") {
        found = { node, pos };
        return false;
      }
      return true;
    });

    if (!found) return false;
    view.dispatch(state.tr.setNodeMarkup(found.pos, undefined, { ...found.node.attrs, ...patch }));
    return true;
  };

  const setInk = (patch) => {
    if (editor.state.selection.empty) return false;
    const current = editor.getAttributes("inkStyle");
    const next = { color: current.color || null, highlight: current.highlight || null, ...patch };
    if (!next.color && !next.highlight) chain().unsetMark("inkStyle").run();
    else chain().setMark("inkStyle", next).run();
    return true;
  };

    // Every match of the query, as positions in the page. Case and regular
    // expressions come from the find bar.
    const collectMatches = (matcher) => {
      const found = [];
      editor.state.doc.descendants((node, pos) => {
        if (!node.isText || !node.text) return true;
        const re = new RegExp(matcher.source, matcher.flags);
        let hit = re.exec(node.text);
        while (hit) {
          if (hit[0].length) found.push({ from: pos + hit.index, to: pos + hit.index + hit[0].length });
          if (hit.index === re.lastIndex) re.lastIndex += 1;
          hit = re.exec(node.text);
        }
        return true;
      });
      return found;
    };

    const findNext = (query, options) => {
      const matcher = buildMatcher(query, options);
      if (!matcher) return;
      const all = collectMatches(matcher);
      if (!all.length) return;
      const cursor = editor.state.selection.to;
      const next = all.find((match) => match.from >= cursor) || all[0];
      editor.chain().focus().setTextSelection(next).scrollIntoView().run();
    };

    const replaceAll = (query, replacement, options) => {
      const matcher = buildMatcher(query, options);
      if (!matcher) return;
      const matches = collectMatches(matcher);
      if (!matches.length) return;

      let tr = editor.state.tr;
      matches.reverse().forEach(({ from, to }) => {
        tr = tr.insertText(replacement, from, to);
      });
      editor.view.dispatch(tr);
    };

    const replaceOne = (query, replacement, options) => {
      const matcher = buildMatcher(query, options);
      if (!matcher) return;
      const { selection } = editor.state;
      if (!selection.empty && matchesWhole(editor.state.doc.textBetween(selection.from, selection.to), matcher)) {
        chain().insertContent(replacement).run();
        return;
      }
      findNext(query, options);
    };

    const jumpToHeading = (text) => {
      if (!text) return;
      let target = null;
      editor.state.doc.descendants((node, pos) => {
        if (target !== null) return false;
        if (node.type.name === "heading" && node.textContent.trim() === String(text).trim()) {
          target = pos;
          return false;
        }
        return true;
      });
      if (target === null) return;
      chain().setTextSelection(target + 1).scrollIntoView().run();
    };

    // The picture or table under the caret, seen as one whole block of the page.
    // A caret at the very end of the page has no block after it, so every read is
    // guarded — a missing neighbour simply means there is nothing to move past.
    const selectedBlock = () => {
      const { doc, selection } = editor.state;
      const $pos = doc.resolve(selection.from);
      if ($pos.depth < 1) return null;
      const index = $pos.index(0);
      const node = doc.child(index);
      if (!node) return null;
      return { node, index };
    };

    const api = {
      ...documentTools(editor),
      bold: () => chain().toggleBold().run(),
      italic: () => chain().toggleItalic().run(),
      underline: () => chain().toggleUnderline().run(),
      superscript: () => chain().toggleSuperscript().run(),
      subscript: () => chain().toggleSubscript().run(),
      strike: () => chain().toggleStrike().run(),
      insertText: (text) => chain().insertContent(String(text)).run(),
      // The paragraph indent rides on the paragraph, so a block indented here is
      // still indented when the document is opened again.
      indent: (delta) => {
        const list = editor.isActive("taskItem") ? "taskItem" : editor.isActive("listItem") ? "listItem" : null;
        if (list) return delta > 0 ? chain().sinkListItem(list).run() : chain().liftListItem(list).run();
        const { state } = editor;
        const tr = state.tr;
        let changed = false;
        state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
          if (node.type.name !== "paragraph" && node.type.name !== "heading") return;
          const current = Number(node.attrs.indent) || 0;
          const next = Math.max(0, Math.min(8, current + delta));
          if (next === current) return;
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          changed = true;
        });
        if (changed) editor.view.dispatch(tr.scrollIntoView());
        return changed;
      },
      // Change case and sort work on the highlighted words, and say so when
      // nothing is highlighted.
      changeCase: (mode = "upper") => {
        const { state } = editor;
        const { from, to, empty } = state.selection;
        if (empty) return false;
        const cases = {
          upper: (text) => text.toUpperCase(),
          lower: (text) => text.toLowerCase(),
          title: (text) => text.toLowerCase().replace(/(^|[\s(“"-])(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase()),
          sentence: (text) => text.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase()),
        };
        // Run by run, so bold words stay bold and paragraphs stay apart.
        const runs = [];
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.isText) runs.push({ from: Math.max(from, pos), to: Math.min(to, pos + node.nodeSize), marks: node.marks });
        });
        const tr = state.tr;
        runs.reverse().forEach((run) => tr.replaceWith(run.from, run.to, state.schema.text(cases[mode](state.doc.textBetween(run.from, run.to)), run.marks)));
        editor.view.dispatch(tr);
        return true;
      },
      // Sorts whole paragraphs or list items, each keeping its own formatting.
      sort: () => {
        const { state } = editor;
        const { $from, $to } = state.selection;
        const range = $from.blockRange($to, (node) => ["doc", "bulletList", "orderedList"].includes(node.type.name));
        if (!range || range.endIndex - range.startIndex < 2) return false;
        const blocks = [];
        for (let i = range.startIndex; i < range.endIndex; i += 1) blocks.push(range.parent.child(i));
        blocks.sort((a, b) => a.textContent.localeCompare(b.textContent, "en", { numeric: true }));
        editor.view.dispatch(state.tr.replaceWith(range.start, range.end, blocks));
        return true;
      },
      code: () => chain().toggleCode().run(),
      ul: () => chain().toggleBulletList().run(),
      ol: () => chain().toggleOrderedList().run(),
      block: (tag) => {
        if (tag === "h1" || tag === "h2" || tag === "h3") {
          chain().setHeading({ level: Number(tag[1]) }).run();
        } else if (tag === "blockquote") {
          chain().setBlockquote().run();
        } else {
          chain().setParagraph().run();
        }
      },
      hr: () => api.insertBlock({ type: "horizontalRule" }),
      hardBreak: () => chain().setHardBreak().run(),
      clear: () => chain().unsetAllMarks().clearNodes().run(),
      undo: () => editor.chain().focus().undo().run(),
      redo: () => editor.chain().focus().redo().run(),
      selectAll: () => chain().selectAll().run(),
      insert: (html) => chain().insertContent(html).run(),
      insertImage: (src, alt) => chain().setTextSelection(editor.state.selection.to).setImage({ src, alt: alt || "" }).run(),
      insertTable: (rows, cols, style) =>
        // After the paragraph the caret is in, so selected words are never replaced.
        chain()
          .setTextSelection(editor.state.selection.$to.parent.inlineContent ? editor.state.selection.$to.end() : editor.state.selection.to)
          .insertTable({ rows, cols, withHeaderRow: true })
          .updateAttributes("table", { tableStyle: style || "grid" })
          .run(),

      // The font and size pickers dress the highlighted words; with nothing
      // highlighted they answer false and the page's own type changes instead.
      fontFamily: (stack) => {
        if (editor.state.selection.empty) return false;
        const current = editor.getAttributes("fontStyle");
        chain().setMark("fontStyle", { fontFamily: stack, fontSize: current.fontSize || null }).run();
        return true;
      },
      fontSize: (px) => {
        if (editor.state.selection.empty) return false;
        const current = editor.getAttributes("fontStyle");
        chain().setMark("fontStyle", { fontFamily: current.fontFamily || null, fontSize: `${px}px` }).run();
        return true;
      },

      // Colour and highlight dress the highlighted words; the other of the two
      // attributes is kept, and clearing both takes the mark off entirely.
      color: (value) => setInk({ color: value || null }),
      highlight: (value) => setInk({ highlight: value || null }),

      // A picture or a table: lift it above or below its neighbour, reshape it,
      // take it out of the page.
      mediaMove: (direction) => {
        const block = selectedBlock();
        if (!block) return;
        const { state } = editor;
        const doc = state.doc;
        const targetIndex = block.index + (direction < 0 ? -1 : 1);
        if (targetIndex < 0 || targetIndex >= doc.childCount) return;
        const sibling = doc.child(targetIndex);
        if (!sibling) return;

        // The two blocks swap places as one region, measured from the page itself
        // so a caret at the end of the text can never leave it undefined.
        let regionStart = 0;
        for (let index = 0; index < Math.min(block.index, targetIndex); index += 1) {
          regionStart += doc.child(index)?.nodeSize || 0;
        }
        const regionEnd = regionStart + block.node.nodeSize + sibling.nodeSize;
        const order = direction < 0 ? [block.node, sibling] : [sibling, block.node];

        editor.view.dispatch(state.tr.replaceWith(regionStart, regionEnd, order).scrollIntoView());
      },
      mediaWidth: (value) => {
        const node = editor.state.selection.node;
        if (!node || node.type.name !== "image") return;
        const max = editor.view.dom.clientWidth || 720;
        const current = node.attrs.width || max;
        const next = value === "full" ? Math.round(max) : Math.min(max, Math.max(80, Math.round(current + value)));
        api.imageUpdate({ width: next });
      },
      mediaTable: (action) => {
        const commands = {
          rowAfter: () => chain().addRowAfter().run(),
          colAfter: () => chain().addColumnAfter().run(),
          deleteRow: () => chain().deleteRow().run(),
          deleteColumn: () => chain().deleteColumn().run(),
          header: () => chain().toggleHeaderRow().run(),
        };
        commands[action]?.();
      },
      mediaDelete: () => {
        if (editor.state.selection.node?.type.name === "image") {
          editor.chain().focus().deleteSelection().run();
          return;
        }
        editor.chain().focus().deleteTable().run();
      },
      paint: () => {
        const { selection } = editor.state;
        if (selection.empty) return;
        paintRecipe.current = selection
          .$from.marks()
          .map((mark) => ({ type: mark.type.name, attrs: mark.attrs }));
      },
      // Shapes and rules: drop one at the caret, restyle the selected one, move
      // it past its neighbour, copy it, take it out of the page.
      insertShape: (kind) => api.insertBlock({ type: "shape", attrs: shapeAttrs(kind) }),
      shapeUpdate: (patch) => updateShape(patch),
      shapeDuplicate: () => {
        const { state } = editor;
        const node = state.doc.nodeAt(state.selection.from);
        if (!node || node.type.name !== "shape") return;
        chain().insertContentAt(state.selection.to, { type: "shape", attrs: { ...node.attrs } }).run();
      },
      shapeMove: (direction) => {
        const { state } = editor;
        const node = state.doc.nodeAt(state.selection.from);
        const found = state.doc.content.findIndex(state.selection.from);
        if (!node || node.type.name !== "shape" || found.index < 0) return;
        const target = found.index + direction;
        if (target < 0 || target >= state.doc.childCount) return;
        const children = [];
        state.doc.forEach((child) => children.push(child));
        [children[found.index], children[target]] = [children[target], children[found.index]];
        editor.view.dispatch(
          state.tr.replaceWith(0, state.doc.content.size, Fragment.fromArray(children)).scrollIntoView()
        );
      },
      shapeDelete: () => {
        if (editor.state.doc.nodeAt(editor.state.selection.from)?.type.name !== "shape") return;
        chain().deleteSelection().run();
      },
      // One alignment control for the page: it moves the prose, the selected
      // shape or the selected picture — whichever the caret is on.
      alignSelection: (value) => {
        if (editor.isActive("shape")) return updateShape({ align: value });
        if (editor.state.selection.node?.type.name === "image") {
          return api.imageUpdate({ align: value });
        }
        if (typeof editor.commands.setTextAlign === "function") {
          return editor.chain().focus().setTextAlign(value).run();
        }
        // A page opened before the alignment extension loaded still aligns: the
        // selected blocks take the attribute one by one.
        const { state } = editor;
        const tr = state.tr;
        state.doc.nodesBetween(state.selection.from, state.selection.to, (node, pos) => {
          if (node.type.name === "paragraph" || node.type.name === "heading") {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: value });
          }
        });
        if (!tr.docChanged) return false;
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
      // A suggestion is applied to the exact span it highlighted — never to a
      // phrase somewhere else on the page that happens to read the same.
      proofFix: (issue) => {
        const range = issueRange(issue);
        if (!range) return false;
        editor.chain().focus().insertContentAt(range, String(issue.suggestion || "")).run();
        return true;
      },
      proofJump: (issue) => {
        const range = issueRange(issue);
        if (!range) return false;
        editor.chain().focus().setTextSelection(range).scrollIntoView().run();
        return true;
      },

      // What the AI writes lands on the highlighted words when there are any, so
      // a rewrite replaces the selection instead of adding to the page.
      replaceSelection: (html) => {
        const { from, to, empty } = editor.state.selection;
        if (empty) return chain().insertContent(html).run();
        return chain().insertContentAt({ from, to }, html).run();
      },
      findNext,
      replaceAll,
      replaceOne,
      jumpToHeading,
      focus: () => editor.commands.focus(),
    };
    return api;
  }, [editor]);

  useEffect(() => {
    if (commandRef) commandRef.current = api;
  }, [api, commandRef]);

  const fontSize = Math.round((prefs.size || 16) * ((prefs.zoom || 100) / 100));

  return (
    <>
    <style>{LOOK_CSS}</style>
    <EditorContent
      editor={editor}
      className={prefs?.showMarks ? "doc-marks" : undefined}
      style={{
        fontFamily: fontStack(prefs.font),
        fontSize: `${fontSize}px`,
        lineHeight: prefs.lineHeight,
        textAlign: prefs.align,
      }}
    />
    </>
  );
}