import { useEffect, useRef } from "react";
import { cleanHtml } from "@/lib/deck/sanitize";

const currentLine = (host) => {
  let node = window.getSelection()?.anchorNode;
  while (node && node !== host && !/^(P|DIV)$/.test(node.nodeName)) node = node.parentNode;
  return node && node !== host ? node : null;
};

export function shiftLevel(host, by) {
  const range = window.getSelection()?.rangeCount ? window.getSelection().getRangeAt(0) : null;
  const lines = range ? [...host.children].filter((line) => range.intersectsNode(line)) : [];
  (lines.length ? lines : [currentLine(host)].filter(Boolean)).forEach((line) => {
    const level = Math.max(0, Math.min(4, (Number(line.getAttribute("data-l")) || 0) + by));
    if (level) line.setAttribute("data-l", String(level));
    else line.removeAttribute("data-l");
  });
  host.dispatchEvent(new Event("input", { bubbles: true }));
}

// The live text field on the slide. It owns its own markup while typing and
// only takes the outside value when that really came from somewhere else.
export default function RichText({ html, onChange, list, style }) {
  const ref = useRef(null);
  const last = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || html === last.current) return;
    const first = last.current === null;
    last.current = html;
    node.innerHTML = cleanHtml(html) || "<p><br></p>";
    if (first) {
      document.execCommand("defaultParagraphSeparator", false, "p");
      document.execCommand("styleWithCSS", false, true);
      node.focus({ preventScroll: true });
      const range = document.createRange();
      range.selectNodeContents(node);
      if (html) range.collapse(false);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }, [html]);

  const emit = () => {
    const node = ref.current;
    if (!node.children.length) {
      const text = node.textContent;
      node.innerHTML = "<p><br></p>";
      if (text) {
        node.firstChild.textContent = text;
        window.getSelection().collapse(node.firstChild.firstChild, text.length);
      } else window.getSelection().collapse(node.firstChild, 0);
    }
    const value = node.textContent || node.children.length > 1 ? cleanHtml(node.innerHTML) : "";
    last.current = value;
    onChange(value);
  };

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label="Slide text"
      spellCheck
      data-list={list}
      data-rich="true"
      className="deck-text w-full cursor-text select-text outline-none"
      style={style}
      onInput={emit}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Tab") {
          event.preventDefault();
          shiftLevel(ref.current, event.shiftKey ? -1 : 1);
        }
        if (event.key === "Escape") ref.current.dispatchEvent(new CustomEvent("deck-done", { bubbles: true }));
      }}
      onPaste={(event) => {
        event.stopPropagation();
        event.preventDefault();
        document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
      }}
    />
  );
}
