import { init } from "@embedpdf/pdfium";

// Changes a PDF itself: its words, pictures, drawings, form fields and pages are
// rewritten in the file, not drawn over it. PDFium (the engine inside Chrome)
// runs in the browser, so a document is never sent anywhere to be edited.
//
// Everything handed out is in "view" points: the page as it is displayed, origin
// at the top left, y going down. `view` and `page` matrices convert to and from
// the file's own coordinates, whatever its rotation or crop.

const TEXT = 1;
const PATH = 2;
const IMAGE = 3;
const FORM = 5;
const WIDGET = 20;
const FIELD_TYPES = { 2: "checkbox", 3: "radio", 4: "select", 5: "list", 6: "text", 7: "signature" };
const HISTORY_BYTES = 180 * 1024 * 1024;
const RETURN_KEY = 13;
// eslint-disable-next-line no-control-regex
const LOOSE = /[\r\n\u0000]/g;

export const FONTS = [
  { id: "sans", label: "Helvetica", css: "Arimo, Arial, Helvetica, sans-serif", names: ["Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Helvetica-BoldOblique"] },
  { id: "serif", label: "Times", css: "Tinos, 'Times New Roman', Times, serif", names: ["Times-Roman", "Times-Bold", "Times-Italic", "Times-BoldItalic"] },
  { id: "mono", label: "Courier", css: "Cousine, 'Courier New', Courier, monospace", names: ["Courier", "Courier-Bold", "Courier-Oblique", "Courier-BoldOblique"] },
];

/* -------------------------------------------------------------- Matrices */

const multiply = (m, n) => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5],
];
const invert = ([a, b, c, d, e, f]) => {
  const det = a * d - b * c;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
};
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const boxOf = (points) => {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
export const unite = (boxes) => boxOf(boxes.flatMap((box) => [[box.x, box.y], [box.x + box.w, box.y + box.h]]));

export class PdfError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

// `assets.wasm` holds the engine; `assets.font(bold)` fetches a font with wide
// language cover, only when someone types letters the basic ones don't have.
export async function createEngine(assets) {
  const lib = await init({ wasmBinary: assets.wasm });
  lib.PDFiumExt_Init();
  return { open: (bytes, password) => PdfFile.open(lib, assets, bytes, password), blank: (size) => PdfFile.blank(lib, assets, size) };
}

export class PdfFile {
  constructor(lib, assets) {
    this.lib = lib;
    this.assets = assets;
    this.heap = lib.pdfium;
    this.pages = new Map();
    this.fonts = new Map();
    this.past = [];
    this.future = [];
    this.dirty = false;
    this.generation = 0;
  }

  static open(lib, assets, bytes, password = "") {
    const file = new PdfFile(lib, assets);
    file.#load(bytes, password);
    // A locked file is worked on unlocked: a page rewritten under the old
    // password could not be saved back.
    if (lib.FPDF_GetSecurityHandlerRevision(file.doc) > 0) lib.EPDF_RemoveEncryption(file.doc);
    return file;
  }

  static blank(lib, assets, [width, height] = [595.28, 841.89]) {
    const file = new PdfFile(lib, assets);
    file.doc = lib.FPDF_CreateNewDocument();
    lib.FPDF_ClosePage(lib.FPDFPage_New(file.doc, 0, width, height));
    return file;
  }

  /* ------------------------------------------------------------- Memory */

  #room(size, work) {
    const pointer = this.heap.wasmExports.malloc(size);
    try {
      return work(pointer);
    } finally {
      this.heap.wasmExports.free(pointer);
    }
  }

  #floats(count, call) {
    return this.#room(count * 4, (pointer) => {
      const steps = Array.from({ length: count }, (_, index) => pointer + index * 4);
      if (!call(...steps)) return null;
      return steps.map((step) => this.heap.getValue(step, "float"));
    });
  }

  #string(call) {
    const size = call(0, 0);
    if (size <= 2) return "";
    return this.#room(size, (pointer) => {
      call(pointer, size);
      return this.heap.UTF16ToString(pointer);
    });
  }

  #wide(text, work) {
    const size = (text.length + 1) * 2;
    return this.#room(size, (pointer) => {
      this.heap.stringToUTF16(text, pointer, size);
      return work(pointer);
    });
  }

  #copyIn(bytes) {
    const pointer = this.heap.wasmExports.malloc(bytes.length);
    this.heap.HEAPU8.set(bytes, pointer);
    return pointer;
  }

  #load(bytes, password) {
    const pointer = this.#copyIn(bytes);
    const doc = this.lib.FPDF_LoadMemDocument(pointer, bytes.length, password);
    if (!doc) {
      this.heap.wasmExports.free(pointer);
      const code = this.lib.FPDF_GetLastError();
      if (code === 4) throw new PdfError("This PDF is locked with a password.", "password");
      throw new PdfError("This file is damaged or isn't a PDF.", "broken");
    }
    this.#release();
    this.doc = doc;
    this.source = pointer;
    // Every id handed out before this moment is now meaningless.
    this.generation += 1;
  }

  #closePages() {
    for (const page of this.pages.values()) this.lib.FPDF_ClosePage(page.pointer);
    this.pages.clear();
  }

  #release() {
    if (!this.doc) return;
    this.#closePages();
    for (const font of this.fonts.values()) this.lib.FPDFFont_Close(font);
    this.fonts.clear();
    this.lib.FPDF_CloseDocument(this.doc);
    if (this.source) this.heap.wasmExports.free(this.source);
    this.doc = 0;
    this.source = 0;
  }

  close() {
    this.#release();
    this.past = [];
    this.future = [];
  }

  save(doc = this.doc) {
    const writer = this.lib.PDFiumExt_OpenFileWriter();
    try {
      this.lib.PDFiumExt_SaveAsCopy(doc, writer);
      const size = this.lib.PDFiumExt_GetFileWriterSize(writer);
      return this.#room(size, (pointer) => {
        this.lib.PDFiumExt_GetFileWriterData(writer, pointer, size);
        return this.heap.HEAPU8.slice(pointer, pointer + size);
      });
    } finally {
      this.lib.PDFiumExt_CloseFileWriter(writer);
    }
  }

  /* ------------------------------------------------------------ History */

  // Every change runs through here: the file as it was is kept for undo, and put
  // back by itself if the change fails half way.
  async change(make) {
    const before = this.save();
    try {
      const result = await make();
      this.past.push(before);
      this.future = [];
      let total = this.past.reduce((sum, bytes) => sum + bytes.length, 0);
      while (total > HISTORY_BYTES && this.past.length > 1) total -= this.past.shift().length;
      this.dirty = true;
      return result;
    } catch (error) {
      this.#load(before, "");
      throw error;
    }
  }

  #step(from, to) {
    if (!from.length) return false;
    to.push(this.save());
    this.#load(from.pop(), "");
    this.dirty = true;
    return true;
  }
  undo() {
    return this.#step(this.past, this.future);
  }
  redo() {
    return this.#step(this.future, this.past);
  }
  restore(bytes) {
    return this.change(() => this.#load(bytes, ""));
  }

  /* -------------------------------------------------------------- Pages */

  get count() {
    return this.lib.FPDF_GetPageCount(this.doc);
  }

  page(index) {
    const known = this.pages.get(index);
    if (known) return known;
    const { lib, heap } = this;
    const pointer = lib.FPDF_LoadPage(this.doc, index);
    if (!pointer) throw new PdfError("We couldn't read that page.", "page");
    const width = lib.FPDF_GetPageWidthF(pointer);
    const height = lib.FPDF_GetPageHeightF(pointer);
    const across = Math.round(width * 100);
    const down = Math.round(height * 100);
    const spot = (x, y) =>
      this.#room(16, (out) => {
        lib.FPDF_DeviceToPage(pointer, 0, 0, across, down, 0, x, y, out, out + 8);
        return [heap.getValue(out, "double"), heap.getValue(out + 8, "double")];
      });
    const origin = spot(0, 0);
    const right = spot(across, 0);
    const bottom = spot(0, down);
    const page = [
      (right[0] - origin[0]) / width, (right[1] - origin[1]) / width,
      (bottom[0] - origin[0]) / height, (bottom[1] - origin[1]) / height,
      origin[0], origin[1],
    ];
    const made = { index, pointer, width, height, page, view: invert(page) };
    this.pages.set(index, made);
    return made;
  }

  sizes() {
    const { lib, heap } = this;
    return Array.from({ length: this.count }, (_, index) =>
      this.#room(8, (out) => {
        lib.FPDF_GetPageSizeByIndexF(this.doc, index, out);
        return { width: heap.getValue(out, "float"), height: heap.getValue(out + 4, "float") };
      })
    );
  }

  render(index, scale, { fields = true } = {}) {
    const { lib, heap } = this;
    const { pointer, width, height } = this.page(index);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const bitmap = lib.FPDFBitmap_CreateEx(w, h, 4, 0, 0);
    if (!bitmap) throw new PdfError("That page is too large to draw at this zoom.", "memory");
    try {
      lib.FPDFBitmap_FillRect(bitmap, 0, 0, w, h, 0xffffffff);
      const flags = 0x01 | 0x10; // comments and marks, in RGBA order
      lib.FPDF_RenderPageBitmap(bitmap, pointer, 0, 0, w, h, 0, flags);
      if (fields) this.#withForm(pointer, (form) => lib.FPDF_FFLDraw(form, bitmap, pointer, 0, 0, w, h, 0, flags));
      const start = lib.FPDFBitmap_GetBuffer(bitmap);
      return { width: w, height: h, data: new Uint8ClampedArray(heap.HEAPU8.slice(start, start + w * h * 4).buffer) };
    } finally {
      lib.FPDFBitmap_Destroy(bitmap);
    }
  }

  rotatePage(index, turns = 1) {
    return this.change(() => {
      const { pointer } = this.page(index);
      this.lib.FPDFPage_SetRotation(pointer, (this.lib.FPDFPage_GetRotation(pointer) + turns + 4) % 4);
      this.#closePages();
    });
  }

  deletePage(index) {
    return this.change(() => {
      if (this.count < 2) throw new PdfError("A PDF needs at least one page.", "last");
      this.#closePages();
      this.lib.FPDFPage_Delete(this.doc, index);
    });
  }

  movePage(from, to) {
    return this.change(() => {
      this.#closePages();
      const moved = this.#room(4, (pointer) => {
        this.heap.setValue(pointer, from, "i32");
        return this.lib.FPDF_MovePages(this.doc, pointer, 1, to);
      });
      if (!moved) throw new PdfError("We couldn't move that page.", "page");
    });
  }

  addPage(index) {
    return this.change(() => {
      const beside = this.page(Math.min(Math.max(index - 1, 0), this.count - 1));
      const { width, height } = beside;
      this.#closePages();
      this.lib.FPDF_ClosePage(this.lib.FPDFPage_New(this.doc, index, width, height));
    });
  }

  #copyPages(from, to, indexes, place) {
    const bring = (pointer, length) => this.lib.FPDF_ImportPagesByIndex(to, from, pointer, length, place);
    const done = indexes
      ? this.#room(indexes.length * 4, (pointer) => {
        indexes.forEach((page, step) => this.heap.setValue(pointer + step * 4, page, "i32"));
        return bring(pointer, indexes.length);
      })
      : bring(0, 0);
    if (!done) throw new PdfError("We couldn't copy those pages.", "page");
  }

  duplicatePage(index) {
    return this.change(() => {
      this.#closePages();
      const carrier = this.lib.FPDF_CreateNewDocument();
      try {
        this.#copyPages(this.doc, carrier, [index], 0);
        this.#copyPages(carrier, this.doc, [0], index + 1);
      } finally {
        this.lib.FPDF_CloseDocument(carrier);
      }
    });
  }

  insertPdf(bytes, place, password = "") {
    return this.change(() => {
      const other = PdfFile.open(this.lib, this.assets, bytes, password);
      try {
        this.#closePages();
        this.#copyPages(other.doc, this.doc, null, place);
        // The new pages still lean on the other file's memory, so this one is
        // written out and opened afresh before that file is let go.
        this.#load(this.save(), "");
        return other.count;
      } finally {
        other.close();
      }
    });
  }

  extract(indexes) {
    const doc = this.lib.FPDF_CreateNewDocument();
    try {
      this.#copyPages(this.doc, doc, indexes, 0);
      return this.save(doc);
    } finally {
      this.lib.FPDF_CloseDocument(doc);
    }
  }

  // A copy whose fields and marks are part of the page and can't be changed.
  flattened() {
    const copy = PdfFile.open(this.lib, this.assets, this.save());
    try {
      for (let index = 0; index < copy.count; index += 1) {
        this.lib.FPDFPage_Flatten(copy.page(index).pointer, 0);
        copy.#closePages();
      }
      return copy.save();
    } finally {
      copy.close();
    }
  }

  /* ----------------------------------------------------- What is on a page */

  #color(object, stroke) {
    const read = stroke ? this.lib.FPDFPageObj_GetStrokeColor : this.lib.FPDFPageObj_GetFillColor;
    return this.#room(16, (out) => {
      if (!read(object, out, out + 4, out + 8, out + 12)) return null;
      const [r, g, b, a] = [0, 4, 8, 12].map((step) => this.heap.getValue(out + step, "i32") & 255);
      return { hex: `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`, alpha: a / 255 };
    });
  }

  #matrix(object) {
    return this.#floats(6, (start) => this.lib.FPDFPageObj_GetMatrix(object, start)) || [1, 0, 0, 1, 0, 0];
  }

  #bounds(object, frame) {
    const edges = this.#floats(4, (...out) => this.lib.FPDFPageObj_GetBounds(object, ...out));
    if (!edges) return null;
    const [left, bottom, right, top] = edges;
    return boxOf([at(frame, left, bottom), at(frame, right, bottom), at(frame, left, top), at(frame, right, top)]);
  }

  #font(object) {
    const { lib, heap } = this;
    const pointer = lib.FPDFTextObj_GetFont(object);
    if (!pointer) return { pointer: 0, name: "", family: "sans", bold: false, italic: false };
    const size = lib.FPDFFont_GetBaseFontName(pointer, 0, 0);
    const name = size
      ? this.#room(size, (out) => {
        lib.FPDFFont_GetBaseFontName(pointer, out, size);
        return heap.UTF8ToString(out);
      })
      : "";
    const flags = lib.FPDFFont_GetFlags(pointer);
    return {
      pointer,
      name: name.replace(/^[A-Z]{6}\+/, ""),
      family: flags & 1 || /cour|mono|consol/i.test(name) ? "mono" : /times|serif|roman|georgia|garamond|cambria|minion|book|palatino|merriw|lora/i.test(name) && !/sans/i.test(name) ? "serif" : "sans",
      bold: /bold|black|heavy|semi/i.test(name) || lib.FPDFFont_GetWeight(pointer) >= 600,
      italic: Boolean(flags & 64) || /ital|obliq/i.test(name),
    };
  }

  #walk(index) {
    const { lib } = this;
    const page = this.page(index);
    const reader = lib.FPDFText_LoadPage(page.pointer);
    const words = [];
    const things = [];
    const fonts = new Map();
    const visit = (object, frame, nested) => {
      const type = lib.FPDFPageObj_GetType(object);
      if (type === FORM) {
        const inside = multiply(this.#matrix(object), frame);
        for (let step = 0; step < lib.FPDFFormObj_CountObjects(object); step += 1) visit(lib.FPDFFormObj_GetObject(object, step), inside, true);
        return;
      }
      const box = this.#bounds(object, frame);
      if (!box) return;
      if (type === TEXT) {
        if (lib.FPDFTextObj_GetTextRenderMode(object) === 3) return; // the unseen layer under a scan
        const text = this.#string((out, size) => lib.FPDFTextObj_GetText(object, reader, out, size)).replace(LOOSE, "");
        const matrix = multiply(this.#matrix(object), frame);
        const size = this.#floats(1, (out) => lib.FPDFTextObj_GetFontSize(object, out))?.[0] || 1;
        const pointer = lib.FPDFTextObj_GetFont(object);
        if (!fonts.has(pointer)) fonts.set(pointer, this.#font(object));
        words.push({
          object, nested, text, box, font: fonts.get(pointer),
          x: matrix[4], y: matrix[5],
          size: size * Math.hypot(matrix[2], matrix[3]),
          angle: Math.atan2(matrix[1], matrix[0]),
          color: this.#color(object),
        });
      } else if (type === IMAGE || type === PATH) {
        things.push({ id: object, kind: type === IMAGE ? "image" : "shape", nested, box, ...(type === PATH ? { color: this.#color(object), stroke: this.#color(object, true) } : {}) });
      }
    };
    try {
      for (let step = 0; step < lib.FPDFPage_CountObjects(page.pointer); step += 1) visit(lib.FPDFPage_GetObject(page.pointer, step), page.view, false);
    } finally {
      lib.FPDFText_ClosePage(reader);
    }
    return { page, words, things };
  }

  // The page's content as someone would point at it: lines of words rather than
  // the loose letters most PDFs store, then its pictures and drawings.
  read(index) {
    const { page, words, things } = this.#walk(index);
    const lines = [];
    for (const word of words) {
      if (!word.text.trim()) continue;
      word.flat = Math.abs(word.angle) < 0.02;
    }
    const real = words.filter((word) => word.text.trim());
    real.sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.size, b.size) * 0.3 ? a.y - b.y : a.box.x - b.box.x));
    for (const word of real) {
      const host = word.flat && lines.findLast((line) => {
        const tail = line.words.at(-1);
        const gap = word.box.x - (tail.box.x + tail.box.w);
        return tail.flat && tail.font.pointer === word.font.pointer && tail.nested === word.nested && Math.abs(tail.y - word.y) < word.size * 0.2
          && Math.abs(tail.size - word.size) < word.size * 0.06 && tail.color?.hex === word.color?.hex && gap > -word.size * 0.6 && gap < word.size * 0.95;
      });
      if (host) host.words.push(word);
      else lines.push({ words: [word] });
    }
    const text = lines.map((line) => {
      const [first] = line.words;
      let written = "";
      let tail = null;
      for (const word of line.words) {
        const gap = tail ? word.box.x - (tail.box.x + tail.box.w) : 0;
        if (tail && gap > word.size * 0.14 && !/\s$/.test(written) && !/^\s/.test(word.text)) written += " ";
        written += word.text;
        tail = word;
      }
      return {
        id: first.object, kind: "text", objects: line.words.map((word) => word.object), nested: first.nested,
        text: written.replace(/\s+$/, ""), box: unite(line.words.map((word) => word.box)), baseline: first.y, x: first.x,
        size: first.size, angle: first.angle, color: first.color?.hex || "#000000",
        font: { family: first.font.family, bold: first.font.bold, italic: first.font.italic, name: first.font.name },
      };
    });
    return { width: page.width, height: page.height, items: [...things, ...text], fields: this.#fields(page) };
  }

  text(index) {
    const { pointer } = this.page(index);
    const reader = this.lib.FPDFText_LoadPage(pointer);
    try {
      const count = this.lib.FPDFText_CountChars(reader);
      if (count < 1) return "";
      return this.#room((count + 1) * 2, (out) => {
        this.lib.FPDFText_GetText(reader, 0, count, out);
        return this.heap.UTF16ToString(out);
      });
    } finally {
      this.lib.FPDFText_ClosePage(reader);
    }
  }

  /* ------------------------------------------------------------- Writing */

  #commit(index) {
    if (!this.lib.FPDFPage_GenerateContent(this.page(index).pointer)) throw new PdfError("We couldn't change that page.", "write");
  }

  // The object back as text, to be sure the letters asked for are really there.
  #readBack(index, object) {
    const reader = this.lib.FPDFText_LoadPage(this.page(index).pointer);
    try {
      return this.#string((out, size) => this.lib.FPDFTextObj_GetText(object, reader, out, size)).replace(LOOSE, "");
    } finally {
      this.lib.FPDFText_ClosePage(reader);
    }
  }

  async #newText(index, text, { family = "sans", bold, italic, size, matrix, color }) {
    const { lib } = this;
    const names = (FONTS.find((font) => font.id === family) || FONTS[0]).names;
    const name = names[(bold ? 1 : 0) + (italic ? 2 : 0)];
    const make = (font) => {
      const object = lib.FPDFPageObj_CreateTextObj(this.doc, font, size);
      this.#wide(text, (out) => lib.FPDFText_SetText(object, out));
      this.#setMatrix(object, matrix);
      this.#paint(object, color);
      lib.FPDFPage_InsertObject(this.page(index).pointer, object);
      return object;
    };
    if (!this.fonts.has(name)) this.fonts.set(name, lib.FPDFText_LoadStandardFont(this.doc, name));
    // The basic fonts write Western European letters; anything else needs the wide one.
    // eslint-disable-next-line no-control-regex
    if (/^[\u0000-\u007e\u00a1-\u00ff]*$/.test(text)) return make(this.fonts.get(name));

    const wide = `wide-${Boolean(bold)}`;
    if (!this.fonts.has(wide)) {
      const bytes = await this.assets.font(Boolean(bold));
      const pointer = this.#copyIn(bytes);
      this.fonts.set(wide, lib.FPDFText_LoadFont(this.doc, pointer, bytes.length, 2, true));
      this.heap.wasmExports.free(pointer);
    }
    const object = make(this.fonts.get(wide));
    if (this.#readBack(index, object).replace(/\s/g, "") !== text.replace(/\s/g, "")) {
      throw new PdfError("Some of those letters aren't in the fonts we can write yet. Latin, Greek and Cyrillic work.", "letters");
    }
    return object;
  }

  #setMatrix(object, matrix) {
    this.#room(24, (out) => {
      matrix.forEach((part, step) => this.heap.setValue(out + step * 4, part, "float"));
      this.lib.FPDFPageObj_SetMatrix(object, out);
    });
  }

  #paint(object, hex, alpha = 1, stroke = false) {
    const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
    (stroke ? this.lib.FPDFPageObj_SetStrokeColor : this.lib.FPDFPageObj_SetFillColor)(object, r, g, b, Math.round(alpha * 255));
  }

  #remove(index, object) {
    if (this.lib.FPDFPage_RemoveObject(this.page(index).pointer, object)) this.lib.FPDFPageObj_Destroy(object);
  }

  #shift(index, objects, matrix) {
    // The move is asked for in view points and applied in the file's own.
    const { page, view } = this.page(index);
    const m = multiply(multiply(view, matrix), page);
    for (const object of objects) this.lib.FPDFPageObj_Transform(object, ...m);
  }

  // Rewriting a page can lose what the engine can't write back, such as some
  // shaded fills. The page is compared before and after everywhere except where
  // it was meant to change.
  #damaged(index, before, boxes) {
    const after = this.render(index, 0.5);
    let wrong = 0;
    for (let y = 0; y < after.height; y += 1) {
      for (let x = 0; x < after.width; x += 1) {
        const spot = (y * after.width + x) * 4;
        const drift = Math.abs(before.data[spot] - after.data[spot]) + Math.abs(before.data[spot + 1] - after.data[spot + 1]) + Math.abs(before.data[spot + 2] - after.data[spot + 2]);
        if (drift > 90 && !boxes.some((box) => x * 2 > box.x - 6 && x * 2 < box.x + box.w + 6 && y * 2 > box.y - 6 && y * 2 < box.y + box.h + 6)) wrong += 1;
      }
    }
    return wrong > 12;
  }

  // What follows on the same line and touches it, so a longer word pushes the
  // rest of its sentence along instead of running over it.
  #followers(index, item) {
    const mine = new Set(item.objects);
    const rest = this.read(index).items
      .filter((other) => other.kind === "text" && !mine.has(other.id) && Math.abs(other.angle) < 0.02 && Math.abs(other.baseline - item.baseline) < item.size * 0.25 && other.box.x >= item.box.x + item.box.w - item.size * 0.3)
      .sort((a, b) => a.box.x - b.box.x);
    const chain = [];
    let edge = item.box.x + item.box.w;
    for (const other of rest) {
      if (other.box.x - edge > item.size * 0.6 || other.nested) break;
      chain.push(other);
      edge = other.box.x + other.box.w;
    }
    return chain;
  }

  find(index, id) {
    return this.read(index).items.find((item) => item.id === id);
  }

  // Changes the words, or how they look, on one line. Its own font is kept when
  // that font holds every letter needed; a PDF usually carries only the letters
  // it already uses, so otherwise the closest basic font takes over the line.
  async setText(index, id, text, style = {}) {
    const item = this.find(index, id);
    if (!item) throw new PdfError("That text has moved. Click it again.", "gone");
    const clean = text.replace(/\s*\n\s*/g, " ").replace(/\s+$/, "");
    const before = this.render(index, 0.5);
    const followers = this.#followers(index, item);
    let method = "kept";
    let covered = false;

    const write = async () => {
      const look = { ...item.font, ...style };
      const restyled = look.family !== item.font.family || Boolean(look.bold) !== item.font.bold || Boolean(look.italic) !== item.font.italic;
      const color = style.color || item.color;
      const size = style.size || item.size;
      if (!clean) {
        this.#erase(index, item);
        this.#commit(index);
        return { id: 0, right: item.box.x + item.box.w };
      }

      const [first] = item.objects;
      if (!restyled && !item.nested) {
        const words = clean === item.text ? null : this.#inOwnFont(index, item, clean);
        if (words !== false) {
          const objects = words || item.objects;
          if (style.color) for (const object of objects) this.#paint(object, color);
          if (size !== item.size) {
            const grow = size / item.size;
            this.#shift(index, objects, [grow, 0, 0, grow, item.x - item.x * grow, item.baseline - item.baseline * grow]);
          }
          this.#commit(index);
          return { id: first };
        }
      }

      method = "replaced";
      const frame = this.page(index).page;
      const turn = [Math.cos(item.angle), Math.sin(item.angle), Math.sin(item.angle), -Math.cos(item.angle), item.x, item.baseline];
      this.#erase(index, item);
      const object = await this.#newText(index, clean, { ...look, size, color, matrix: multiply(turn, frame) });
      this.#commit(index);
      return { id: object };
    };

    return this.change(async () => {
      const wide = { ...item.box, w: this.page(index).width - item.box.x };
      let result = await write();
      if (this.#damaged(index, before, [wide])) {
        throw new PdfError("damaged", "damaged");
      }
      if (result.id && followers.length) {
        const now = this.find(index, result.id);
        const push = now ? now.box.x + now.box.w - (item.box.x + item.box.w) : 0;
        if (Math.abs(push) > 0.2) {
          this.#shift(index, followers.flatMap((other) => other.objects), [1, 0, 0, 1, push, 0]);
          this.#commit(index);
        }
      }
      return { ...result, method, covered };
    }).catch(async (error) => {
      if (error.code !== "damaged") throw error;
      return this.change(async () => {
        // The old words stay in the file under a patch of the paper's colour.
        covered = true;
        const spot = before.data;
        const px = (Math.max(Math.round((item.box.y - 1) / 2), 0) * before.width + Math.max(Math.round(item.box.x / 2) - 1, 0)) * 4;
        const paper = `#${[spot[px], spot[px + 1], spot[px + 2]].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
        this.#shape(index, { type: "rect", box: { x: item.box.x - 1, y: item.box.y - 1, w: item.box.w + 2, h: item.box.h + 2 }, fill: paper });
        const turn = [Math.cos(item.angle), Math.sin(item.angle), Math.sin(item.angle), -Math.cos(item.angle), item.x, item.baseline];
        const object = clean
          ? await this.#newText(index, clean, { ...item.font, ...style, size: style.size || item.size, color: style.color || item.color, matrix: multiply(turn, this.page(index).page) })
          : 0;
        this.#commit(index);
        return { id: object, method: "replaced", covered };
      });
    });
  }

  #inOwnFont(index, item, text) {
    const { lib } = this;
    const [first, ...others] = item.objects;
    const { words } = this.#walk(index);
    const mine = words.find((word) => word.object === first);
    const held = new Set(words.filter((word) => word.font.pointer === mine.font.pointer).flatMap((word) => [...word.text]));
    const embedded = lib.FPDFFont_GetIsEmbedded(mine.font.pointer) === 1;
    const needed = [...new Set(text)];
    if (embedded ? needed.some((letter) => letter !== " " && !held.has(letter)) : needed.some((letter) => letter > "\u00ff")) return false;

    const put = (object, words) => this.#wide(words, (out) => lib.FPDFText_SetText(object, out));
    if (!text.includes(" ") || held.has(" ") || !embedded) {
      const old = mine.text;
      put(first, text);
      if (this.#readBack(index, first).replace(/\s/g, "") === text.replace(/\s/g, "")) {
        others.forEach((object) => this.#remove(index, object));
        return [first];
      }
      put(first, old);
      return false;
    }

    // A font without a space: each word is placed by hand, a space apart.
    const size = this.#floats(1, (out) => lib.FPDFTextObj_GetFontSize(first, out))?.[0] || 1;
    const matrix = this.#matrix(first);
    const { view } = this.page(index);
    const made = [];
    let edge = item.box.x;
    for (const word of text.split(" ").filter(Boolean)) {
      let object = first;
      if (made.length) {
        object = lib.FPDFPageObj_CreateTextObj(this.doc, mine.font.pointer, size);
        put(object, word);
        this.#setMatrix(object, matrix);
        this.#paint(object, item.color);
        lib.FPDFPage_InsertObject(this.page(index).pointer, object);
      } else put(object, word);
      const box = this.#bounds(object, view);
      if (made.length) this.#shift(index, [object], [1, 0, 0, 1, edge + item.size * 0.26 - box.x, 0]);
      edge = made.length ? edge + item.size * 0.26 + box.w : box.x + box.w;
      made.push(object);
    }
    others.forEach((object) => this.#remove(index, object));
    return made;
  }

  #erase(index, item) {
    if (!item.nested) {
      for (const object of item.objects || [item.id]) this.#remove(index, object);
      return;
    }
    if (item.kind !== "text") throw new PdfError("That is part of a group inside the PDF and can't be changed on its own. Cover it with a white-out box instead.", "nested");
    // Words inside a grouped block are cut out of the block itself.
    const inset = { x: item.box.x + 0.2, y: item.box.y + item.box.h * 0.25, w: item.box.w - 0.4, h: item.box.h * 0.5 };
    this.#cut(index, inset);
  }

  #cut(index, box) {
    const { page, pointer } = this.page(index);
    const area = boxOf([at(page, box.x, box.y), at(page, box.x + box.w, box.y + box.h)]);
    this.#room(16, (out) => {
      [area.x, area.y + area.h, area.x + area.w, area.y].forEach((edge, step) => this.heap.setValue(out + step * 4, edge, "float"));
      this.lib.EPDFText_RedactInRect(pointer, out, true, false);
    });
  }

  async addText(index, { x, y, text, size = 14, color = "#111827", family, bold, italic }) {
    return this.change(async () => {
      const made = [];
      const frame = this.page(index).page;
      let line = 0;
      for (const words of text.replace(/\s+$/, "").split("\n")) {
        if (words.trim()) made.push(await this.#newText(index, words, { family, bold, italic, size, color, matrix: multiply([1, 0, 0, -1, x, y + size * (0.8 + line * 1.25)], frame) }));
        line += 1;
      }
      this.#commit(index);
      return made[0];
    });
  }

  async addImage(index, bytes, type, box) {
    return this.change(() => {
      const object = this.#image(index, bytes, type, box);
      this.#commit(index);
      return object;
    });
  }

  #image(index, bytes, type, box) {
    const { lib } = this;
    const { pointer, page } = this.page(index);
    const object = lib.FPDFPageObj_NewImageObj(this.doc);
    const data = this.#copyIn(bytes);
    const set = type === "image/jpeg" ? lib.EPDFImageObj_SetJpeg : lib.EPDFImageObj_SetPng;
    // Not freed on success: the picture is read again when the file is written.
    if (!set(pointer, 0, object, data, bytes.length)) {
      this.heap.wasmExports.free(data);
      lib.FPDFPageObj_Destroy(object);
      throw new PdfError("We couldn't read that picture. Use a PNG or JPEG.", "image");
    }
    this.#setMatrix(object, multiply([box.w, 0, 0, -box.h, box.x, box.y + box.h], page));
    lib.FPDFPage_InsertObject(pointer, object);
    return object;
  }

  replaceImage(index, id, bytes, type, ratio) {
    return this.change(() => {
      const { box, nested } = this.find(index, id);
      if (nested) throw new PdfError("That picture is part of a group inside the PDF and can't be swapped.", "nested");
      // The new picture keeps its own shape inside the space the old one had.
      const w = Math.min(box.w, box.h * ratio);
      const h = w / ratio;
      this.#remove(index, id);
      const object = this.#image(index, bytes, type, { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h });
      this.#commit(index);
      return object;
    });
  }

  // Page numbers, headers, footers and watermarks: the same words on every page,
  // placed by where they should sit. `{page}` and `{pages}` are filled in.
  stampPages({ text, place = "bottom-center", size = 11, color = "#111827", opacity = 1, diagonal = false, bold = false, family = "sans", skipFirst = false }) {
    return this.change(async () => {
      const [down, across] = place.split("-");
      const margin = 28;
      const total = this.count;
      let stamped = 0;
      for (let index = skipFirst ? 1 : 0; index < total; index += 1) {
        const { width, height, page: frame, view } = this.page(index);
        const words = text.replaceAll("{page}", String(index + 1)).replaceAll("{pages}", String(total));
        const angle = diagonal ? Math.atan2(height, width) : 0;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const object = await this.#newText(index, words, { family, bold, size, color, matrix: multiply([c, -s, -s, -c, 0, 0], frame) });
        this.#paint(object, color, opacity);
        const box = this.#bounds(object, view);
        const x = across === "left" ? margin : across === "right" ? width - margin - box.w : (width - box.w) / 2;
        const y = down === "top" ? margin : down === "bottom" ? height - margin - box.h : (height - box.h) / 2;
        this.#shift(index, [object], [1, 0, 0, 1, x - box.x, y - box.y]);
        this.#commit(index);
        stamped += 1;
      }
      return stamped;
    });
  }

  addShape(index, shape) {
    return this.change(() => {
      const object = this.#shape(index, shape);
      this.#commit(index);
      return object;
    });
  }

  #shape(index, { type, box, points, fill, stroke, width = 2, opacity = 1, multiply: mix, dash }) {
    const { lib } = this;
    const { page, pointer } = this.page(index);
    const spot = (x, y) => at(page, x, y);
    const start = (x, y) => lib.FPDFPageObj_CreateNewPath(...spot(x, y));
    let path;
    if (type === "rect") {
      path = start(box.x, box.y);
      for (const [x, y] of [[box.x + box.w, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h]]) lib.FPDFPath_LineTo(path, ...spot(x, y));
      lib.FPDFPath_Close(path);
    } else if (type === "ellipse") {
      const [rx, ry] = [box.w / 2, box.h / 2];
      const [cx, cy] = [box.x + rx, box.y + ry];
      const k = 0.5523;
      path = start(cx + rx, cy);
      for (const curve of [
        [cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry], [cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy],
        [cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry], [cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy],
      ]) lib.FPDFPath_BezierTo(path, ...spot(curve[0], curve[1]), ...spot(curve[2], curve[3]), ...spot(curve[4], curve[5]));
      lib.FPDFPath_Close(path);
    } else {
      // A list of strokes, each a list of points: pen, line, arrow, tick, cross.
      points.forEach((line, step) => {
        if (step) lib.FPDFPath_MoveTo(path, ...spot(...line[0]));
        else path = start(...line[0]);
        for (const point of line.slice(1)) lib.FPDFPath_LineTo(path, ...spot(...point));
      });
    }
    if (fill) this.#paint(path, fill, opacity);
    if (stroke) {
      this.#paint(path, stroke, opacity, true);
      lib.FPDFPageObj_SetStrokeWidth(path, width);
      lib.FPDFPageObj_SetLineCap(path, 1);
      lib.FPDFPageObj_SetLineJoin(path, 1);
      if (dash) {
        this.#room(8, (out) => {
          this.heap.setValue(out, width * 3, "float");
          this.heap.setValue(out + 4, width * 2.5, "float");
          lib.FPDFPageObj_SetDashArray(path, out, 2, 0);
        });
      }
    }
    lib.FPDFPath_SetDrawMode(path, fill ? 1 : 0, Boolean(stroke));
    if (mix) lib.FPDFPageObj_SetBlendMode(path, "Multiply");
    lib.FPDFPage_InsertObject(pointer, path);
    return path;
  }

  // Moves and resizes: the box it was in becomes the box it is asked to fill.
  place(index, id, to) {
    return this.change(() => {
      const item = this.find(index, id);
      if (!item) throw new PdfError("That has moved. Click it again.", "gone");
      if (item.nested) throw new PdfError("That is part of a group inside the PDF and can't be moved on its own.", "nested");
      const { box } = item;
      const sx = box.w > 0.5 ? to.w / box.w : 1;
      const sy = box.h > 0.5 ? to.h / box.h : 1;
      const before = this.render(index, 0.5);
      this.#shift(index, item.objects || [id], [sx, 0, 0, sy, to.x - box.x * sx, to.y - box.y * sy]);
      this.#commit(index);
      if (this.#damaged(index, before, [box, to])) throw new PdfError("Moving that would damage other parts of this page, so nothing was changed.", "damaged");
      return id;
    });
  }

  recolor(index, id, { fill, stroke }) {
    return this.change(() => {
      const item = this.find(index, id);
      if (!item || item.nested) throw new PdfError("That can't be recoloured on its own.", "nested");
      if (fill) this.#paint(id, fill, item.color?.alpha ?? 1);
      if (stroke) this.#paint(id, stroke, item.stroke?.alpha ?? 1, true);
      this.#commit(index);
      return id;
    });
  }

  remove(index, id) {
    return this.change(() => {
      const item = this.find(index, id);
      if (!item) return;
      const before = this.render(index, 0.5);
      this.#erase(index, item);
      this.#commit(index);
      if (this.#damaged(index, before, [item.box])) throw new PdfError("Removing that would damage other parts of this page, so nothing was changed. Cover it with a white-out box instead.", "damaged");
    });
  }

  // Takes the words and pictures under the box out of the file, then blacks it
  // out: nothing is left underneath to copy.
  redact(index, box) {
    return this.change(() => {
      this.#cut(index, box);
      for (const item of this.read(index).items) {
        if (item.kind !== "image") continue;
        const over = Math.min(item.box.x + item.box.w, box.x + box.w) > Math.max(item.box.x, box.x) && Math.min(item.box.y + item.box.h, box.y + box.h) > Math.max(item.box.y, box.y);
        if (!over) continue;
        const inside = item.box.x >= box.x - 1 && item.box.y >= box.y - 1 && item.box.x + item.box.w <= box.x + box.w + 1 && item.box.y + item.box.h <= box.y + box.h + 1;
        if (!inside || item.nested) throw new PdfError("The box crosses a picture. Drag it around the whole picture, or delete the picture first.", "image");
        this.#remove(index, item.id);
      }
      const object = this.#shape(index, { type: "rect", box, fill: "#000000" });
      this.#commit(index);
      return object;
    });
  }

  async replaceAll(find, swap, { matchCase = false } = {}) {
    const pattern = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "g" : "gi");
    let count = 0;
    await this.change(async () => {
      for (let index = 0; index < this.count; index += 1) {
        // Read again after each line: a change can move what follows it.
        const seen = new Set();
        for (;;) {
          const item = this.read(index).items.find((line) => line.kind === "text" && !seen.has(line.id) && line.text.match(pattern));
          if (!item) break;
          count += item.text.match(pattern).length;
          const steps = this.past.length;
          const result = await this.setText(index, item.id, item.text.replace(pattern, () => swap));
          this.past.length = Math.min(this.past.length, steps); // one undo for the lot
          seen.add(item.id).add(result.id);
        }
      }
    });
    if (!count) this.past.pop();
    return count;
  }

  search(find, matchCase = false) {
    const wanted = matchCase ? find : find.toLowerCase();
    const found = [];
    if (!wanted) return found;
    for (let index = 0; index < this.count; index += 1) {
      for (const item of this.read(index).items) {
        if (item.kind === "text" && (matchCase ? item.text : item.text.toLowerCase()).includes(wanted)) found.push({ page: index, id: item.id, box: item.box, text: item.text });
      }
    }
    return found;
  }

  /* -------------------------------------------------------- Form fields */

  #withForm(pointer, work) {
    const { lib } = this;
    const info = lib.PDFiumExt_OpenFormFillInfo();
    const form = lib.PDFiumExt_InitFormFillEnvironment(this.doc, info);
    lib.FORM_OnAfterLoadPage(pointer, form);
    try {
      return work(form);
    } finally {
      lib.FORM_OnBeforeClosePage(pointer, form);
      lib.PDFiumExt_ExitFormFillEnvironment(form);
      lib.PDFiumExt_CloseFormFillInfo(info);
    }
  }

  #fields({ pointer, view }) {
    const { lib } = this;
    const total = lib.FPDFPage_GetAnnotCount(pointer);
    if (!total) return [];
    return this.#withForm(pointer, (form) => {
      const fields = [];
      for (let index = 0; index < total; index += 1) {
        const mark = lib.FPDFPage_GetAnnot(pointer, index);
        if (!mark) continue;
        try {
          if (lib.FPDFAnnot_GetSubtype(mark) !== WIDGET) continue;
          const type = FIELD_TYPES[lib.FPDFAnnot_GetFormFieldType(form, mark)];
          const edges = this.#floats(4, (start) => lib.FPDFAnnot_GetRect(mark, start));
          if (!type || !edges || lib.FPDFAnnot_GetFlags(mark) & 2) continue;
          const [left, top, right, bottom] = edges;
          const flags = lib.FPDFAnnot_GetFormFieldFlags(form, mark);
          const name = this.#string((out, size) => lib.FPDFAnnot_GetFormFieldName(form, mark, out, size));
          const field = {
            index, type, name,
            label: this.#string((out, size) => lib.FPDFAnnot_GetFormFieldAlternateName(form, mark, out, size)) || name,
            box: boxOf([at(view, left, top), at(view, right, bottom)]),
            locked: Boolean(flags & 1),
            required: Boolean(flags & 2),
          };
          if (type === "checkbox" || type === "radio") field.checked = Boolean(lib.FPDFAnnot_IsChecked(form, mark));
          else field.value = this.#string((out, size) => lib.FPDFAnnot_GetFormFieldValue(form, mark, out, size));
          if (type === "text") field.multiline = Boolean(flags & (1 << 12));
          if (type === "select" || type === "list") {
            field.options = Array.from({ length: Math.max(lib.FPDFAnnot_GetOptionCount(form, mark), 0) }, (_, step) =>
              this.#string((out, size) => lib.FPDFAnnot_GetOptionLabel(form, mark, step, out, size))
            );
          }
          fields.push(field);
        } finally {
          lib.FPDFPage_CloseAnnot(mark);
        }
      }
      return fields;
    });
  }

  setField(index, field, value) {
    return this.change(() => {
      const { lib } = this;
      const { pointer } = this.page(index);
      this.#withForm(pointer, (form) => {
        const mark = lib.FPDFPage_GetAnnot(pointer, field);
        try {
          if (!lib.FORM_SetFocusedAnnot(form, mark)) throw new PdfError("That field can't be filled in.", "field");
          const type = FIELD_TYPES[lib.FPDFAnnot_GetFormFieldType(form, mark)];
          if (type === "text") {
            lib.FORM_SelectAllText(form, pointer);
            this.#wide(value, (out) => lib.FORM_ReplaceSelection(form, pointer, out));
          } else if (type === "select" || type === "list") {
            lib.FORM_SetIndexSelected(form, pointer, value, true);
          } else if (Boolean(lib.FPDFAnnot_IsChecked(form, mark)) !== value) {
            lib.FORM_OnChar(form, pointer, RETURN_KEY, 0);
          }
          lib.FORM_ForceToKillFocus(form);
        } finally {
          lib.FPDFPage_CloseAnnot(mark);
        }
      });
    });
  }
}
