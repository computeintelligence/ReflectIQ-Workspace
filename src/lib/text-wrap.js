// Fitting text to a width in any script, with whatever ruler the caller draws with.

// Letters every PDF reader can show without a font being embedded.
const STANDARD = /^[\x20-\x7e\xa0-\xff\u20ac\u2018\u2019\u201c\u201d\u2013\u2014\u2022\u2026]*$/;
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
// Scripts written without spaces between words.
const UNSPACED = /[\u0e00-\u0eff\u0f00-\u0fff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff]/;

export const fitsStandardFont = (text) => STANDARD.test(text);

// The first letter with a direction decides, as it does in a browser.
export function isRightToLeft(text) {
  const letter = /\p{L}/u.exec(String(text || ""));
  return Boolean(letter && RIGHT_TO_LEFT.test(letter[0]));
}

function pieces(word, granularity) {
  const parts = [];
  for (const { segment, isWordLike } of new Intl.Segmenter(undefined, { granularity }).segment(word)) {
    // Closing punctuation stays with the word before it.
    if (parts.length && isWordLike === false) parts[parts.length - 1] += segment;
    else parts.push(segment);
  }
  return parts;
}

export function wrapText(text, width, measure) {
  const rows = [];
  let row = "";

  const place = (part, joiner) => {
    if (!row) {
      if (measure(part) <= width) {
        row = part;
        return true;
      }
      return false;
    }
    if (measure(row + joiner + part) > width) return false;
    row += joiner + part;
    return true;
  };
  const next = () => {
    if (row) rows.push(row);
    row = "";
  };

  // Tries the whole word, then its parts, then single characters, so nothing is
  // ever wider than the line and nothing is cut off.
  const add = (part, joiner, finer) => {
    if (place(part, joiner)) return;
    const breaksAnywhere = finer[0] === "word" && UNSPACED.test(part);
    if (!breaksAnywhere) {
      next();
      if (place(part, "")) return;
    }
    if (!finer.length) {
      row = part;
      return;
    }
    pieces(part, finer[0]).forEach((piece, index) => add(piece, index ? "" : joiner, finer.slice(1)));
  };

  for (const word of String(text || "").split(/\s+/).filter(Boolean)) add(word, " ", ["word", "grapheme"]);
  next();
  return rows;
}
