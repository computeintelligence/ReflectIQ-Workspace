import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import SlideView from "@/components/slides/SlideView";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Draws slides off screen with the same component the editor uses, then turns
// each one into a picture for a download or a print.
export async function slidePictures({ deck, urls, slides, scale = 1.5, onStep }) {
  const { default: html2canvas } = await import("html2canvas");
  const { w, h } = deck.size;
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;background:#fff`;
  document.body.appendChild(host);
  const root = createRoot(host);
  const out = [];
  try {
    await document.fonts?.ready;
    for (let i = 0; i < slides.length; i += 1) {
      const { slide, index } = slides[i];
      onStep?.(i + 1, slides.length);
      flushSync(() => root.render(<SlideView key={slide.id} deck={deck} slide={slide} index={index} urls={urls} />));
      await Promise.all([...host.querySelectorAll("img")].map((img) => (img.complete ? null : new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; }))));
      await document.fonts?.ready;
      await wait(40);
      out.push(await html2canvas(host.firstElementChild, { width: w, height: h, scale, useCORS: true, backgroundColor: "#ffffff", logging: false }));
    }
  } finally {
    root.unmount();
    host.remove();
  }
  return out;
}

const save = (url, name) => { const link = document.createElement("a"); link.href = url; link.download = name; link.click(); };

export async function deckPdf({ perPage = 1, print, name, ...rest }) {
  const { jsPDF } = await import("jspdf");
  const { w, h } = rest.deck.size;
  const pictures = await slidePictures({ ...rest, scale: perPage > 1 ? 1 : 1.5 });
  const page = perPage === 1 ? [w * 0.75, h * 0.75] : [595, 842];
  const pdf = new jsPDF({ unit: "pt", format: page, orientation: page[0] > page[1] ? "landscape" : "portrait" });
  const cols = perPage >= 4 ? 2 : 1;
  const rows = perPage / cols;
  pictures.forEach((canvas, i) => {
    const slot = i % perPage;
    if (i && !slot) pdf.addPage(page, page[0] > page[1] ? "landscape" : "portrait");
    const data = canvas.toDataURL("image/jpeg", 0.92);
    if (perPage === 1) { pdf.addImage(data, "JPEG", 0, 0, page[0], page[1]); return; }
    const cw = (page[0] - 72 - (cols - 1) * 18) / cols;
    const ch = (page[1] - 72 - (rows - 1) * 18) / rows;
    const k = Math.min(cw / w, ch / h);
    const x = 36 + (slot % cols) * (cw + 18) + (cw - w * k) / 2;
    const y = 36 + Math.floor(slot / cols) * (ch + 18) + (ch - h * k) / 2;
    pdf.addImage(data, "JPEG", x, y, w * k, h * k);
    pdf.setDrawColor(190).rect(x, y, w * k, h * k);
  });
  if (print) {
    pdf.autoPrint();
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0";
    frame.src = pdf.output("bloburl");
    document.body.appendChild(frame);
    setTimeout(() => frame.remove(), 120000);
  } else pdf.save(`${name}.pdf`);
}

export async function deckPng({ name, ...rest }) {
  const pictures = await slidePictures({ ...rest, scale: 2 });
  for (let i = 0; i < pictures.length; i += 1) {
    save(pictures[i].toDataURL("image/png"), `${name}-${rest.slides[i].index + 1}.png`);
    await wait(250);
  }
}
