import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { newId } from "@/lib/sheet/model";

// Commands that can be repeated. Anything that opens a window, leaves the sheet
// or belongs to one moment is left out of a recording.
const CAN = new Set(["style", "toggle", "look", "hAlign", "format", "decimals", "size", "indent", "borders", "merge", "table", "clear", "fill", "fillWay", "stamp", "autoSum", "insert", "remove", "shiftCells", "hide", "unhide", "setSize", "fit", "sort", "filter", "clearFilter", "refilter", "dedupe", "split", "tidy", "addRule", "setRules", "addCheck", "removeCheck", "chart", "smartart", "shape", "textBox", "textArt", "equation", "sparkline", "clearSparkline", "group", "ungroup", "foldAll", "clearOutline", "pageBreak", "printArea", "printTitles", "print", "freeze", "gridlines", "zeros", "rtl", "theme", "justifyWrap", "symbol", "type", "addSheet"]);

export default function useMacros({ wb, run }) {
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(null);
  const steps = useRef([]);
  const { sel, sheet } = wb;

  const note = useCallback((name, args) => {
    if (!recording || paused || playing || !CAN.has(name)) return;
    steps.current.push({ name, args: JSON.parse(JSON.stringify(args.map((arg) => (arg === undefined ? null : arg)))), sel: { r: sel.r, c: sel.c, areas: sel.areas } });
  }, [recording, paused, playing, sel]);

  const record = () => {
    if (!recording) { steps.current = []; setPaused(false); setRecording(true); toast("Recording. Type and use the ribbon, then press Stop recording."); return; }
    setRecording(false);
    setPaused(false);
    if (!steps.current.length) { toast("Nothing was recorded."); return; }
    const macros = wb.doc.macros || [];
    run("setMacros", [...macros, { id: newId("k"), name: `Macro ${macros.length + 1}`, steps: steps.current.slice(0, 500) }]);
    run("panel", "macros");
  };

  // Each step waits for the one before it to reach the sheet.
  const play = (macro, relative) => {
    const first = macro.steps[0]?.sel;
    if (!first) return;
    setPlaying({ steps: macro.steps, i: 0, ready: false, dr: relative ? sel.r - first.r : 0, dc: relative ? sel.c - first.c : 0 });
  };
  useEffect(() => {
    if (!playing) return;
    const { steps: list, i, ready, dr, dc } = playing;
    if (i >= list.length) { setPlaying(null); toast.success("Macro finished"); return; }
    const step = list[i];
    const move = (area) => ({ r1: area.r1 + dr, r2: area.r2 + dr, c1: area.c1 + dc, c2: area.c2 + dc });
    if (!ready) {
      const areas = step.sel.areas.map(move);
      if (areas.some((area) => area.r1 < 0 || area.c1 < 0 || area.r2 >= sheet.rows || area.c2 >= sheet.cols)) { setPlaying(null); toast.error("The macro stopped: its next step falls outside the sheet."); return; }
      wb.select({ r: step.sel.r + dr, c: step.sel.c + dc, areas });
      setPlaying({ ...playing, ready: true });
      return;
    }
    if (CAN.has(step.name)) run(step.name, ...step.args.map((arg) => (arg === null ? undefined : step.name === "type" ? { ...arg, r: arg.r + dr, c: arg.c + dc } : arg)));
    setPlaying({ ...playing, i: i + 1, ready: false });
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  return { recording, paused, playing: Boolean(playing), note, record, pause: () => setPaused((now) => !now), play };
}
