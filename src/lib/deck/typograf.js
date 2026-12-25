// Plain typewriter punctuation turned into proper typography.
export const typograf = (text) =>
  String(text)
    .replace(/\.{3}/g, "…")
    .replace(/(?<![\d-])(\d{1,4}) ?[-–] ?(?=\d{1,4}(?![\d-]))/g, "$1–")
    .replace(/\s+--?\s+/g, " — ")
    .replace(/(^|[\s([{—])"/g, "$1“").replace(/"/g, "”")
    .replace(/(^|[\s([{—“])'/g, "$1‘").replace(/'/g, "’")
    .replace(/\((c)\)/gi, "©").replace(/\((r)\)/gi, "®").replace(/\((tm)\)/gi, "™")
    .replace(/(\d) ?x ?(?=\d)/gi, "$1 × ")
    .replace(/ {2,}/g, " ").replace(/ +([,;:!?])/g, "$1");
