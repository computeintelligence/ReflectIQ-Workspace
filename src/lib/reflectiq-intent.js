// What a message is asking for, when it names a finished file. Only used on the
// dedicated page, where nothing is open and the request should produce the file
// itself rather than a discussion about it.
const KINDS = [
  { kind: "image", flavor: "poster", pattern: /\bposters?\b/i },
  { kind: "image", flavor: "flyer", pattern: /\bflyers?\b/i },
  {
    kind: "image",
    flavor: "image",
    pattern: /\b(logo|graphic|banner|book cover|cover art|social post|instagram post|invitation|artwork)\b/i,
  },
  { kind: "deck", pattern: /\b(deck|slide deck|presentation|slides|pitch)\b/i },
  { kind: "sheet", pattern: /\b(spreadsheet|excel|xlsx|worksheet|budget|tracker|ledger|balance sheet)\b/i },
  {
    kind: "document",
    pattern:
      /\b(document|pdf|word doc|docx|report|proposal|brief|contract|letter|memo|plan|essay|ebook|whitepaper|guide|invoice|resume|cv)\b/i,
  },
];

const ACTION =
  /\b(create|make|generate|design|build|draft|write|prepare|produce|give me|put together|need|want|i'?d like|help me)\b/i;

export function detectFileRequest(text) {
  const value = String(text || "");
  if (!ACTION.test(value)) return null;
  const hit = KINDS.find((item) => item.pattern.test(value));
  if (!hit) return null;
  return { kind: hit.kind, flavor: hit.flavor };
}