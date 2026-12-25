import { useCallback, useEffect, useRef, useState } from "react";
import ImageTools from "@/components/composer/docs/ImageTools";
import { fontStack } from "@/lib/docs-editor";
import { htmlToMd, mdToHtml } from "@/lib/rich-text";
import usePageImages from "@/hooks/usePageImages";

const BLOCK_NAMES = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "LI", "PRE", "TD", "TH"]);
const BLOCK_TAGS = { normal: "p", quote: "blockquote", h1: "h1", h2: "h2", h3: "h3" };
const MARKS = { bold: "strong", italic: "em", strike: "s", code: "code" };
const BLOCK_LEVEL = /<(table|hr|pre|div|h[1-6]|ul|ol|blockquote)\b/i;

function blockStyleOf(node, root) {
  let element = node && node.nodeType === 1 ? node : node?.parentElement;
  while (element && element !== root) {
    const tag = element.tagName;
    if (tag === "H1") return "h1";
    if (tag === "H2") return "h2";
    if (tag === "H3") return "h3";
    if (tag === "BLOCKQUOTE") return "quote";
    if (tag === "P" || tag === "DIV") return "normal";
    element = element.parentElement;
  }
  return "normal";
}

const toElement = (node) => (node && node.nodeType === 3 ? node.parentElement : node);

// The writing surface: real formatted text, not Markdown source. Formatting is
// applied by wrapping the selected words directly, so it never depends on where
// the browser thinks the focus is. Pictures sit inside the text, can be dragged
// to another paragraph and resized from the corner handle.
export default function RichPage({
  content,
  onChange,
  prefs,
  placeholder,
  commandRef,
  onStyleChange,
  onMarkChange,
  onPaintDone,
  paintArmed,
  onShortcut,
}) {
  const surface = useRef(null);
  const lastEmitted = useRef(content);
  const savedRange = useRef(null);
  const recipe = useRef(null);
  const paintOn = useRef(Boolean(paintArmed));

  const [initialHtml] = useState(() => mdToHtml(content));
  const [empty, setEmpty] = useState(!String(content).trim());

  useEffect(() => {
    paintOn.current = Boolean(paintArmed);
  }, [paintArmed]);

  const emit = useCallback(() => {
    const element = surface.current;
    if (!element) return;
    const markdown = htmlToMd(element.innerHTML);
    lastEmitted.current = markdown;
    setEmpty(!markdown.trim());
    onChange(markdown);
  }, [onChange]);

  const images = usePageImages(surface, emit);
  const imagesRef = useRef(images);
  imagesRef.current = images;

  // Anything from outside the page — an upload, an AI rewrite, a restored
  // version — replaces what is on the page. Typing never comes through here.
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    if (content === lastEmitted.current) return;
    lastEmitted.current = content;
    element.innerHTML = mdToHtml(content);
    setEmpty(!String(content).trim());
    savedRange.current = null;
    imagesRef.current?.clear();
  }, [content]);

  // The caret is remembered while focus moves to a menu or toolbar, and the
  // paragraph style is reported so the style picker stays honest.
  useEffect(() => {
    const handle = () => {
      const element = surface.current;
      const selection = window.getSelection();
      if (!element || !selection || !selection.rangeCount) return;
      const range = selection.getRangeAt(0);
      if (!element.contains(range.commonAncestorContainer)) return;

      savedRange.current = range.cloneRange();
      onStyleChange?.(blockStyleOf(range.startContainer, element));
      const start = toElement(range.startContainer);
      onMarkChange?.({
        bold: Boolean(start?.closest?.("strong, b")),
        italic: Boolean(start?.closest?.("em, i")),
        strike: Boolean(start?.closest?.("s, strike, del")),
        code: Boolean(start?.closest?.("code")),
      });

      if (paintOn.current && recipe.current && !range.collapsed) {
        const marks = recipe.current;
        recipe.current = null;
        paintOn.current = false;
        Object.entries(MARKS).forEach(([kind, tag]) => {
          const has = Boolean(toElement(range.startContainer)?.closest?.(tag));
          if (has !== Boolean(marks[kind])) toggleMark(tag, range, false);
        });
        setBlock(BLOCK_TAGS[marks.block] || "p", false);
        onPaintDone?.();
        emit();
      }
    };

    document.addEventListener("selectionchange", handle);
    return () => document.removeEventListener("selectionchange", handle);
  });

  // Put the caret back where the writer left it before reaching for a control.
  const restore = () => {
    const element = surface.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const selection = window.getSelection();
    if (!selection) return;

    if (savedRange.current && element.contains(savedRange.current.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
      return;
    }

    if (selection.rangeCount && element.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      savedRange.current = selection.getRangeAt(0).cloneRange();
      return;
    }

    const range = document.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
    savedRange.current = range.cloneRange();
  };

  const currentRange = () => {
    const element = surface.current;
    const selection = window.getSelection();
    if (!element || !selection || !selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    return element.contains(range.commonAncestorContainer) ? range : null;
  };

  const holdRange = (range) => {
    savedRange.current = range.cloneRange();
  };

  const caretAfter = (node) => {
    const range = document.createRange();
    range.setStartAfter(node);
    range.collapse(true);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    holdRange(range);
  };

  // Bold, italic, strikethrough and code: wrap the words, or unwrap them when
  // they already carry the mark.
  const toggleMark = (tagName, givenRange, report = true) => {
    const element = surface.current;
    const range = givenRange || currentRange();
    if (!element || !range || range.collapsed) return;

    const start = toElement(range.startContainer);
    const inside = start && element.contains(start) ? start.closest(tagName) : null;

    if (inside && element.contains(inside)) {
      const parent = inside.parentNode;
      while (inside.firstChild) parent.insertBefore(inside.firstChild, inside);
      parent.removeChild(inside);
      if (parent.normalize) parent.normalize();
      const after = document.createRange();
      after.selectNodeContents(parent);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(after);
      holdRange(after);
      if (report) emit();
      return;
    }

    const wrapper = document.createElement(tagName);
    wrapper.appendChild(range.extractContents());
    range.insertNode(wrapper);
    caretAfter(wrapper);
    if (report) emit();
  };

  // Headings, quotes and normal text: the whole paragraph changes tag.
  const setBlock = (tagName, report = true) => {
    const element = surface.current;
    const range = currentRange();
    if (!element || !range) return;

    let block = toElement(range.startContainer);
    while (block && block !== element && !BLOCK_NAMES.has(block.tagName)) block = block.parentElement;
    if (!block || block === element) return;

    const replacement = document.createElement(tagName);
    while (block.firstChild) replacement.appendChild(block.firstChild);
    block.parentNode.replaceChild(replacement, block);

    const after = document.createRange();
    after.selectNodeContents(replacement);
    after.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(after);
    holdRange(after);
    if (report) emit();
  };

  const makeList = (ordered) => {
    const element = surface.current;
    const range = currentRange();
    if (!element || !range) return;

    const start = toElement(range.startContainer);
    const item = start && element.contains(start) ? start.closest("li") : null;

    if (item) {
      const list = item.parentElement;
      const paragraph = document.createElement("p");
      while (item.firstChild) paragraph.appendChild(item.firstChild);
      if (!paragraph.firstChild) paragraph.appendChild(document.createElement("br"));
      list.parentNode.replaceChild(paragraph, item);
      if (!list.querySelector("li")) list.remove();
      const after = document.createRange();
      after.selectNodeContents(paragraph);
      after.collapse(false);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(after);
      holdRange(after);
      emit();
      return;
    }

    let block = start;
    while (block && block !== element && !["P", "DIV", "H1", "H2", "H3", "BLOCKQUOTE"].includes(block.tagName)) {
      block = block.parentElement;
    }
    if (!block || block === element) return;

    const list = document.createElement(ordered ? "ol" : "ul");
    const entry = document.createElement("li");
    while (block.firstChild) entry.appendChild(block.firstChild);
    if (!entry.firstChild) entry.appendChild(document.createElement("br"));
    list.appendChild(entry);
    block.parentNode.replaceChild(list, block);

    const after = document.createRange();
    after.selectNodeContents(entry);
    after.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(after);
    holdRange(after);
    emit();
  };

  const clearFormat = () => {
    const range = currentRange();
    if (!range) return;
    if (!range.collapsed) {
      const text = document.createTextNode(range.extractContents().textContent);
      range.insertNode(text);
      const after = document.createRange();
      after.selectNodeContents(text);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(after);
      holdRange(after);
    }
    setBlock("p");
  };

  const insertDivider = () => {
    const element = surface.current;
    const range = currentRange();
    if (!element || !range) return;
    range.collapse(false);
    const divider = document.createElement("hr");
    range.insertNode(divider);
    const paragraph = document.createElement("p");
    paragraph.appendChild(document.createElement("br"));
    divider.parentNode.insertBefore(paragraph, divider.nextSibling);
    const after = document.createRange();
    after.setStart(paragraph, 0);
    after.collapse(true);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(after);
    holdRange(after);
    emit();
  };

  // Inserted HTML: pictures drop into the sentence, tables and rules go in as
  // their own block just below the paragraph being written.
  const insertHtml = (html) => {
    const element = surface.current;
    if (!element || !html) return;

    const range = currentRange();
    const template = document.createElement("template");
    template.innerHTML = html;
    const nodes = [...template.content.childNodes].filter(
      (node) => node.nodeType === 1 || (node.nodeType === 3 && node.nodeValue.trim())
    );
    if (!nodes.length) return;

    let last = null;

    if (BLOCK_LEVEL.test(html)) {
      let block = toElement(range?.startContainer);
      while (block && block !== element && !BLOCK_NAMES.has(block.tagName)) block = block.parentElement;
      const anchor = block && block !== element ? block : null;
      const parent = anchor ? anchor.parentNode : element;
      const spot = anchor ? anchor.nextSibling : null;
      nodes.forEach((node) => {
        parent.insertBefore(node, spot);
        last = node;
      });
    } else {
      if (!range) return;
      range.deleteContents();
      const marker = document.createComment("insert");
      range.insertNode(marker);
      nodes.forEach((node) => marker.parentNode.insertBefore(node, marker));
      last = nodes[nodes.length - 1];
      marker.remove();
    }

    element.querySelectorAll("img").forEach((picture) => picture.setAttribute("draggable", "false"));

    const picture = last && last.tagName === "IMG" ? last : last?.querySelector?.("img");
    if (picture) {
      images.selectImage(picture);
      emit();
      return;
    }

    const cell = last?.querySelector?.("td, th") || (last?.tagName === "TABLE" ? last.querySelector("td, th") : null);
    const target = cell || last;
    if (target) {
      const after = document.createRange();
      after.selectNodeContents(target);
      after.collapse(true);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(after);
      holdRange(after);
    }
    emit();
  };

  const apply = (command, arg) => {
    const element = surface.current;
    if (!element) return;
    images.clear();

    if (command === "paint") {
      restore();
      const range = currentRange();
      if (!range || range.collapsed) return;
      const start = toElement(range.startContainer);
      recipe.current = {
        bold: Boolean(start?.closest?.("strong, b")),
        italic: Boolean(start?.closest?.("em, i")),
        strike: Boolean(start?.closest?.("s, strike, del")),
        block: blockStyleOf(range.startContainer, element),
      };
      return;
    }

    if (command === "insert") {
      restore();
      insertHtml(arg);
      return;
    }

    restore();

    switch (command) {
      case "bold":
        toggleMark("strong");
        break;
      case "italic":
        toggleMark("em");
        break;
      case "strike":
        toggleMark("s");
        break;
      case "code":
        toggleMark("code");
        break;
      case "ul":
        makeList(false);
        break;
      case "ol":
        makeList(true);
        break;
      case "block":
        setBlock(arg);
        break;
      case "clear":
        clearFormat();
        break;
      case "hr":
        insertDivider();
        break;
      case "undo":
        document.execCommand("undo");
        break;
      case "redo":
        document.execCommand("redo");
        break;
      case "selectAll": {
        const range = document.createRange();
        range.selectNodeContents(element);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        holdRange(range);
        break;
      }
      default:
        break;
    }
  };

  // Menus and dialogs hold the focus until they close, so every command waits
  // for the caret to be free before it touches the page.
  const run = (command, arg, tries = 0) => {
    if (!surface.current) return;
    if (document.querySelector('[role="dialog"]') && tries < 20) {
      window.setTimeout(() => run(command, arg, tries + 1), 50);
      return;
    }
    window.setTimeout(() => apply(command, arg), 0);
  };

  const findNext = (query) => {
    if (!query) return;
    surface.current?.focus();
    if (typeof window.find === "function") window.find(query, false, false, true, false, false, false);
  };

  const replaceAll = (query, replacement) => {
    const element = surface.current;
    if (!element || !query) return;
    const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      pattern.lastIndex = 0;
      if (pattern.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(pattern, replacement);
    });
    emit();
  };

  const replaceOne = (query, replacement) => {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.toString().toLowerCase() === String(query).toLowerCase()) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(replacement));
      emit();
      return;
    }
    findNext(query);
  };

  const jumpToHeading = (text) => {
    const element = surface.current;
    if (!element || !text) return;
    const target = [...element.querySelectorAll("h1, h2, h3")].find(
      (node) => node.textContent.trim() === String(text).trim()
    );
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(true);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    holdRange(range);
  };

  useEffect(() => {
    if (!commandRef) return;
    commandRef.current = {
      run,
      findNext,
      replaceAll,
      replaceOne,
      jumpToHeading,
      focus: () => surface.current?.focus(),
    };
  });

  const handleClick = (event) => {
    if (event.target.tagName !== "IMG") images.clear();
  };

  const handleInput = () => {
    if (images.selectedRef.current) images.clear();
    emit();
  };

  const handleKeyDown = (event) => {
    if (images.selectedRef.current && (event.key === "Backspace" || event.key === "Delete")) {
      event.preventDefault();
      images.removeImage();
      return;
    }
    if (event.key === "Escape" && images.selectedRef.current) {
      images.clear();
      return;
    }
    if (!event.metaKey && !event.ctrlKey) return;
    const key = event.key.toLowerCase();
    if (key === "k" || key === "o" || key === "f" || key === "s") {
      event.preventDefault();
      onShortcut?.(key);
    }
  };

  const handlePaste = (event) => {
    const text = event.clipboardData?.getData("text/plain");
    if (text == null) return;
    event.preventDefault();
    const range = currentRange();
    if (!range) return;
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    caretAfter(node);
    emit();
  };

  const fontSize = Math.round(prefs.size * (prefs.zoom / 100));

  return (
    <div className="relative">
      {empty && (
        <p
          className="pointer-events-none absolute left-0 top-0 select-none text-ink-muted/60"
          style={{ fontFamily: fontStack(prefs.font), fontSize: `${fontSize}px`, lineHeight: prefs.lineHeight }}
        >
          {placeholder}
        </p>
      )}

      <div
        ref={surface}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Chapter text"
        spellCheck="true"
        onInput={handleInput}
        onClick={handleClick}
        onPointerDown={images.handlePointerDown}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        dangerouslySetInnerHTML={{ __html: initialHtml }}
        style={{
          fontFamily: fontStack(prefs.font),
          fontSize: `${fontSize}px`,
          lineHeight: prefs.lineHeight,
          textAlign: prefs.align,
        }}
        className="doc-surface min-h-[62vh] w-full"
      />

      {images.selected && images.box && (
        <ImageTools
          box={images.box}
          onResizeStart={images.startResize}
          onSetWidth={images.setImageWidth}
          onRemove={images.removeImage}
        />
      )}
    </div>
  );
}