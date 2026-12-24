import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

const A4 = { width: 595.28, height: 841.89, margin: 48 };

export function textToPdf(text, title) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = A4.width - A4.margin * 2;
  let y = A4.margin;

  if (title) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text(String(title), A4.margin, y);
    y += 30;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const lines = doc.splitTextToSize(String(text || ""), width);
  lines.forEach((line) => {
    if (y > A4.height - A4.margin) {
      doc.addPage();
      y = A4.margin;
    }
    doc.text(line, A4.margin, y);
    y += 16;
  });

  return doc.output("blob");
}

export async function htmlToPdf(html) {
  const host = document.createElement("div");
  host.setAttribute(
    "style",
    "position:fixed;left:-99999px;top:0;width:794px;padding:48px;background:#fff;color:#111;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6"
  );
  host.innerHTML = html;
  document.body.appendChild(host);

  try {
    const canvas = await html2canvas(host, { scale: 2, backgroundColor: "#ffffff" });
    const image = canvas.toDataURL("image/png");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const width = A4.width - A4.margin * 2;
    const height = (canvas.height * width) / canvas.width;
    const pageHeight = A4.height - A4.margin * 2;

    let remaining = height;
    doc.addImage(image, "PNG", A4.margin, A4.margin, width, height);
    remaining -= pageHeight;

    while (remaining > 0) {
      doc.addPage();
      doc.addImage(image, "PNG", A4.margin, A4.margin - (height - remaining), width, height);
      remaining -= pageHeight;
    }

    return doc.output("blob");
  } finally {
    host.remove();
  }
}

export function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve({ dataUrl: String(reader.result), width: image.width, height: image.height });
      image.onerror = () => reject(new Error("We couldn't read that image."));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("We couldn't read that file."));
    reader.readAsDataURL(file);
  });
}

export function imageToPdf({ dataUrl, width, height }) {
  const doc = new jsPDF({
    unit: "pt",
    format: "a4",
    orientation: width > height ? "landscape" : "portrait",
  });
  const pageWidth = doc.internal.pageSize.getWidth() - A4.margin * 2;
  const pageHeight = doc.internal.pageSize.getHeight() - A4.margin * 2;
  const ratio = Math.min(pageWidth / width, pageHeight / height);
  const w = width * ratio;
  const h = height * ratio;

  doc.addImage(
    dataUrl,
    "JPEG",
    A4.margin + (pageWidth - w) / 2,
    A4.margin + (pageHeight - h) / 2,
    w,
    h
  );

  return doc.output("blob");
}

export function reencodeImage({ dataUrl, width, height }, type) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (type === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => {
      context.drawImage(image, 0, 0, width, height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("That conversion didn't produce a file."))),
        type,
        0.92
      );
    };
    image.onerror = () => reject(new Error("We couldn't read that image."));
    image.src = dataUrl;
  });
}

export function textOf(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("We couldn't read that file."));
    reader.readAsText(file);
  });
}

// What can be turned into what. The picker shows only the targets that apply to
// the file in hand, so a conversion never silently does nothing.
export function targetsFor(file) {
  const name = String(file?.name || "").toLowerCase();
  const type = String(file?.type || "");
  if (type.startsWith("image/")) return ["pdf", "png", "jpg"];
  if (type === "application/pdf" || name.endsWith(".pdf")) return [];
  if (name.endsWith(".md") || name.endsWith(".txt") || name.endsWith(".csv")) return ["pdf", "txt"];
  if (name.endsWith(".html") || name.endsWith(".htm") || type === "text/html") return ["pdf"];
  return [];
}