import wasmUrl from "@embedpdf/pdfium/pdfium.wasm?url";
import regular from "@/assets/fonts/NotoSans-Regular.ttf?url";
import bold from "@/assets/fonts/NotoSans-Bold.ttf?url";
import { createEngine } from "@/lib/pdf/engine";

const bytes = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The PDF editor didn't load. Check your connection and try again.");
  return new Uint8Array(await response.arrayBuffer());
};

let engine = null;

// One engine for the whole visit, fetched the first time a PDF is opened.
export function pdfEngine() {
  engine ||= bytes(wasmUrl)
    .then((wasm) => createEngine({ wasm, font: (heavy) => bytes(heavy ? bold : regular) }))
    .catch((error) => {
      engine = null;
      throw error;
    });
  return engine;
}
