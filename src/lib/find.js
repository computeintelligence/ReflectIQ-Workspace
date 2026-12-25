// Matching for Find and Replace: plain, case-sensitive or a regular expression.
// One matcher is built from the box and then reused for counting and replacing.
export function buildMatcher(query, { caseSensitive = false, regex = false } = {}) {
  const text = String(query || "");
  if (!text) return null;
  const flags = caseSensitive ? "g" : "gi";
  if (regex) {
    try {
      return new RegExp(text, flags);
    } catch {
      return null;
    }
  }
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags);
}

export function countMatches(text, matcher) {
  if (!matcher) return 0;
  const fresh = new RegExp(matcher.source, matcher.flags);
  return (String(text || "").match(fresh) || []).length;
}

export function matchesWhole(text, matcher) {
  if (!matcher) return false;
  const fresh = new RegExp(`^(?:${matcher.source})$`, matcher.flags.replace("g", ""));
  return fresh.test(String(text || ""));
}