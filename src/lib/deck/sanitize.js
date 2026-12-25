// Slide text is stored as a small slice of HTML. A shared deck is opened by
// other people, so only formatting survives: no scripts, handlers or remote CSS.
const TAGS = new Set(["P", "BR", "SPAN", "B", "I", "U", "S", "STRIKE", "SUB", "SUP", "A", "STRONG", "EM", "FONT", "DIV"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH", "TEMPLATE", "NOSCRIPT", "TEXTAREA", "TITLE"]);
const STYLES = ["color", "background-color", "font-size", "font-family", "font-weight", "font-style", "text-decoration", "text-decoration-line", "text-align", "vertical-align"];
const cache = new Map();

export const safeHref = (href) => (/^(https?:|mailto:|tel:|#slide=)/i.test(String(href || "").trim()) ? String(href).trim() : "");

function clean(node, doc) {
  const out = doc.createDocumentFragment();
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      out.appendChild(doc.createTextNode(child.data));
      return;
    }
    if (child.nodeType !== 1 || DROP.has(child.tagName.toUpperCase())) return;
    const inner = clean(child, doc);
    if (!TAGS.has(child.tagName)) {
      out.appendChild(inner);
      return;
    }
    const copy = doc.createElement(child.tagName === "DIV" ? "p" : child.tagName);
    const level = Number(child.getAttribute("data-l"));
    if (level > 0 && level < 5) copy.setAttribute("data-l", String(level));
    STYLES.forEach((name) => {
      const value = child.style?.getPropertyValue(name);
      if (value && !/url|expression|@|\\/i.test(value)) copy.style.setProperty(name, value);
    });
    if (child.tagName === "A") {
      const href = safeHref(child.getAttribute("href"));
      if (href) {
        copy.setAttribute("href", href);
        copy.setAttribute("target", "_blank");
        copy.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (child.tagName === "FONT") {
      const color = child.getAttribute("color");
      const face = child.getAttribute("face");
      if (color) copy.style.color = color;
      if (face) copy.style.fontFamily = face;
    }
    copy.appendChild(inner);
    out.appendChild(copy);
  });
  return out;
}

export function cleanHtml(html) {
  const source = String(html || "");
  if (!source || typeof window === "undefined") return "";
  if (cache.has(source)) return cache.get(source);
  const doc = new DOMParser().parseFromString("<body></body>", "text/html");
  const from = new DOMParser().parseFromString(source, "text/html");
  const holder = doc.createElement("div");
  holder.appendChild(clean(from.body, doc));
  const result = holder.innerHTML;
  if (cache.size > 800) cache.clear();
  cache.set(source, result);
  return result;
}
