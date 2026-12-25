import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// The proofreading highlights: each issue marks the exact words it is about, so
// the page shows what a grammar checker would underline — and clicking one opens
// the fix for that span alone.
export const proofKey = new PluginKey("proof");

function decorate(doc, issues) {
  if (!Array.isArray(issues) || !issues.length) return DecorationSet.empty;
  const list = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return true;
    const text = node.text.toLowerCase();

    issues.forEach((issue) => {
      const quote = String(issue?.original || "").trim().toLowerCase();
      if (quote.length < 2) return;
      const at = text.indexOf(quote);
      if (at === -1) return;

      const from = pos + at;
      const to = from + quote.length;
      if (list.some((deco) => deco.from < to && from < deco.to)) return;

      list.push(Decoration.inline(from, to, { class: `proof-error proof-${issue.type || "style"}` }, { issue }));
    });

    return true;
  });

  return DecorationSet.create(doc, list);
}

const ProofMarks = Extension.create({
  name: "proofMarks",

  addOptions() {
    return { onPick: () => {} };
  },

  addCommands() {
    return {
      setProofIssues:
        (issues) =>
        ({ tr, dispatch }) => {
          if (dispatch) dispatch(tr.setMeta(proofKey, { issues }).setMeta("addToHistory", false));
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const { onPick } = this.options;

    return [
      new Plugin({
        key: proofKey,
        state: {
          init: () => ({ issues: [], decorations: DecorationSet.empty }),
          apply: (tr, value, _oldState, newState) => {
            const meta = tr.getMeta(proofKey);
            const issues = meta ? meta.issues || [] : value.issues;
            // The highlights follow the text: they are rebuilt whenever the words
            // move, so a fix never points at a phrase that has already changed.
            if (meta || tr.docChanged) return { issues, decorations: decorate(newState.doc, issues) };
            return value;
          },
        },
        props: {
          decorations(state) {
            return proofKey.getState(state)?.decorations || DecorationSet.empty;
          },
          handleClickOn(view, pos, _node, _nodePos, event) {
            const set = proofKey.getState(view.state)?.decorations;
            if (!set) return false;
            const hit = set.find(pos, pos + 1)[0] || set.find(Math.max(0, pos - 1), pos)[0];
            if (!hit?.spec?.issue) return false;
            onPick?.(hit.spec.issue, event);
            return false;
          },
        },
      }),
    ];
  },
});

export default ProofMarks;