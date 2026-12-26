// Looks are named designs for one paragraph: text art, text boxes, captions, a
// drop cap. The words stay ordinary text. The page, the print view and the
// exported files all read this one stylesheet.
export const TEXT_ART_LOOKS = [
  { id: "art1", name: "Blue fill", css: "color:#2b66d4" },
  { id: "art2", name: "Orange, dark outline", css: "color:#ed7d31;-webkit-text-stroke:1px #1f2430" },
  { id: "art3", name: "White, blue outline", css: "color:#fff;-webkit-text-stroke:1.5px #2b66d4" },
  { id: "art4", name: "Gold glow", css: "color:#1f2430;text-shadow:0 1px 8px #ffb800" },
  { id: "art5", name: "Italic display", css: "color:#6d4aff;font-family:'Playfair Display',Georgia,serif;font-style:italic" },
  { id: "art6", name: "Spaced capitals", css: "color:#0f766e;text-transform:uppercase;letter-spacing:.16em" },
  { id: "art7", name: "Soft shadow", css: "color:#6b7280;text-shadow:2px 3px 3px rgba(31,36,48,.45)" },
  { id: "art8", name: "Blue glow", css: "color:#fff;-webkit-text-stroke:1px #2b66d4;text-shadow:0 0 12px #2b66d4" },
  { id: "art9", name: "Poster", css: "color:#c0392b;font-family:Impact,'Arial Black',sans-serif;font-weight:400" },
];

export const BOX_LOOKS = [
  { id: "box", name: "Simple text box", css: "border:1.5px solid #6b7280" },
  { id: "tint", name: "Shaded box", css: "background:#eaf0fb;border-left:5px solid #2f5fb8" },
  { id: "dark", name: "Dark box", css: "background:#1f2430;color:#fff" },
  { id: "note", name: "Note box", css: "background:#fef9c3;border:1px solid #fde68a" },
];

const each = (list, base) => list.map((item) => `[data-look="${item.id}"]{${base}${item.css}}`).join("\n");

export const LOOK_CSS = `
${each(TEXT_ART_LOOKS, "font-size:2.6em!important;font-weight:800;line-height:1.2!important;")}
${each(BOX_LOOKS, "padding:12px 16px;border-radius:4px;")}
[data-look="title"]{font-size:2.2em!important;font-weight:700;line-height:1.2!important}
[data-look="subtitle"]{font-size:1.25em!important;color:#6b7280}
[data-look="caption"]{font-size:.85em!important;font-style:italic;color:#6b7280}
[data-look="footnote"]{font-size:.82em!important;border-top:1px solid #d9dce3;padding-top:.35em}
[data-look="footnote"]+[data-look="footnote"]{border-top:0;padding-top:0}
[data-look="dropcap"]::first-letter{float:left;font-size:3.3em;line-height:.85;padding:.05em .09em 0 0;font-weight:700}
[data-look="tight"]{margin-top:0!important;margin-bottom:0!important}`;

const NAMES = new Set([...TEXT_ART_LOOKS, ...BOX_LOOKS].map((item) => item.id).concat(["title", "subtitle", "caption", "footnote", "dropcap", "tight"]));
export const isLook = (name) => NAMES.has(name);
