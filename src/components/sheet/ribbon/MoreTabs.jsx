import { ArrowDownAZ, ArrowUpAZ, BarChart3, Calculator, Filter, FilterX, History, Lightbulb, Lock, MessageCircleMore, Network, Table2, Users, WandSparkles } from "lucide-react";
import AiMark from "@/components/reflectiq/AiMark";
import { Big, BigMenu, Col, Item, Mini, Sep, Tick } from "@/components/slides/studio/ui";
import { PLUGIN_ART, Sym } from "./art";
import { Line } from "./FormulaTab";
import { pick, select } from "./shared";

export function DataTab({ x }) {
  const { run, sheet } = x;
  return (
    <>
      <BigMenu art={<Sym id="getData" />} label="Get|Data">{(close) => <><Item onClick={() => { close(); x.openFile(); }}>From Excel, CSV or TXT file</Item><Item onClick={pick(close, run, "panel", "links")}>From a web address</Item></>}</BigMenu>
      <Sep />
      <Big art={<Sym id="links" />} label="External|Links" onClick={() => run("panel", "links")} />
      <Sep />
      <Col className="mx-1"><Mini icon={Filter} label="Filter" active={Boolean(sheet.filter)} onClick={() => run("filter")} /><Mini icon={FilterX} label="Clear the filter" disabled={!sheet.filter} onClick={() => run("clearFilter")} /></Col>
      <Col className="mx-1"><Mini icon={ArrowDownAZ} label="Sort ascending" onClick={() => run("sort", false)} /><Mini icon={ArrowUpAZ} label="Sort descending" onClick={() => run("sort", true)} /></Col>
      <Big art={<Sym id="sortBox" />} label="Custom|Sort" onClick={() => run("panel", "sort")} />
      <Sep />
      <Big art={<Sym id="toColumns" />} label="Text to|Columns" onClick={() => run("panel", "columns")} />
      <Big art={<Sym id="dupes" />} label="Remove|Duplicates" onClick={() => run("dedupe")} />
      <Big art={<Sym id="validate" />} label="Data|Validation" onClick={() => run("panel", "checks")} />
      <Sep />
      <Big art={<Sym id="goal" />} label="Goal|Seek" onClick={() => run("panel", "goal")} />
      <Big art={<Sym id="solver" />} label="Solver" onClick={() => run("panel", "solver")} />
      <Sep />
      <BigMenu art={<Sym id="groupLines" />} label="Group">{(close) => <><Item onClick={pick(close, run, "group", "row")}>Group rows</Item><Item onClick={pick(close, run, "group", "col")}>Group columns</Item><Item disabled={!sheet.outline?.row?.length} onClick={pick(close, run, "foldAll", { axis: "row", shut: true })}>Close all row groups</Item><Item disabled={!sheet.outline?.row?.length} onClick={pick(close, run, "foldAll", { axis: "row", shut: false })}>Open all row groups</Item></>}</BigMenu>
      <BigMenu art={<Sym id="ungroupLines" />} label="Ungroup">{(close) => <><Item onClick={pick(close, run, "ungroup", "row")}>Ungroup rows</Item><Item onClick={pick(close, run, "ungroup", "col")}>Ungroup columns</Item><Item disabled={!sheet.outline} onClick={pick(close, run, "clearOutline")}>Clear outline</Item></>}</BigMenu>
    </>
  );
}

export function CollaborationTab({ x }) {
  const { run, room } = x;
  return (
    <>
      <Big icon={Users} label="Sharing" onClick={() => run("panel", "share")} />
      <BigMenu art={<Sym id="coedit" />} label="Co-editing|Mode">{(close) => <><Item active={room.mode === "fast"} onClick={() => { close(); room.setMode("fast"); }}>Fast<span className="block text-[11px] text-[#5b6475]">Changes show as they are made</span></Item><Item active={room.mode === "strict"} onClick={() => { close(); room.setMode("strict"); }}>Strict<span className="block text-[11px] text-[#5b6475]">Changes wait until you press Save</span></Item>{room.mode === "strict" && <Item onClick={() => { close(); room.sync(); }}>Send and get changes now</Item>}</>}</BigMenu>
      <Sep />
      <Big art={<Sym id="comment" />} label="Add|Comment" onClick={() => x.comment()} />
      <BigMenu art={<Sym id="commentOff" />} label="Delete">{(close) => <><Item disabled={!x.cell?.c?.length} onClick={() => { close(); x.cell.c.forEach((item) => run("deleteComment", { r: x.sel.r, c: x.sel.c, id: item.id })); }}>Comments in this cell</Item><Item onClick={pick(close, run, "allComments", "deleteMine")}>My comments on this sheet</Item><Item onClick={pick(close, run, "allComments", "delete")}>All comments on this sheet</Item></>}</BigMenu>
      <BigMenu art={<Sym id="commentOk" />} label="Resolve">{(close) => <><Item disabled={!x.cell?.c?.length} onClick={() => { close(); x.cell.c.forEach((item) => run("resolveComment", { r: x.sel.r, c: x.sel.c, id: item.id, done: true })); }}>Comments in this cell</Item><Item onClick={pick(close, run, "allComments", "resolve")}>All comments on this sheet</Item></>}</BigMenu>
      <Sep />
      <Big icon={MessageCircleMore} label="Chat" onClick={() => run("panel", "chat")} />
      <Sep />
      <Big icon={History} label="Version|History" onClick={() => run("panel", "versions")} />
    </>
  );
}

export function ProtectionTab({ x }) {
  const { run, s, sheet, doc, object } = x;
  const shape = ["shape", "image", "smartart", "chart", "ink"].includes(object?.kind);
  return (
    <>
      <Big icon={Lock} label="Encrypt" active={x.sealed} onClick={() => run("panel", "encrypt")} />
      <Sep />
      <Big art={<Sym id="protectBook" />} label="Protect|workbook" active={Boolean(doc.locked)} onClick={() => run("panel", "protectBook")} />
      <Big art={<Sym id="protectSheet" />} label="Protect|Sheet" active={Boolean(sheet.locked)} onClick={() => run("panel", "protectSheet")} />
      <Col className="mx-1"><Tick label="Locked Cell" checked={!s.open} disabled={Boolean(sheet.locked)} onChange={() => run("openCells")} /><Tick label="Hidden Formulas" checked={Boolean(s.hide)} disabled={Boolean(sheet.locked)} onChange={() => run("hideFormulas")} /></Col>
      <Col className="mx-1"><Tick label="Shape Locked" checked={shape && !object.free} disabled={!shape || Boolean(sheet.locked)} onChange={() => run("lockObject", "free")} /><Tick label="Lock Text" checked={object?.kind === "shape" && !object.textFree} disabled={object?.kind !== "shape" || Boolean(sheet.locked)} onChange={() => run("lockObject", "textFree")} /></Col>
      <Sep />
      <Big art={<Sym id="protectRange" />} label="Protect|Range" onClick={() => run("panel", "ranges")} />
    </>
  );
}

export function ViewTab({ x }) {
  const { run, view, sheet } = x;
  const views = sheet.views || [];
  const show = (key, label) => <Tick label={label} checked={view[key] !== false} onChange={(on) => run("show", key, on)} />;
  return (
    <>
      <BigMenu art={<Sym id="eye" />} label="Sheet|View">{(close) => <><Item active={!sheet.view} onClick={pick(close, run, "sheetView", { what: "close" })}>Default</Item>{views.map((item) => <Item key={item.id} active={sheet.view === item.id} onClick={pick(close, run, "sheetView", { what: "open", id: item.id })}>{item.name}</Item>)}{sheet.view && <Item onClick={pick(close, run, "sheetView", { what: "delete", id: sheet.view })}>Delete this view</Item>}</>}</BigMenu>
      <Col><Line art={<Sym id="eyePlus" size={18} />} label="New" onClick={() => run("sheetView", { what: "new" })} /><Line art={<Sym id="eyeOff" size={18} />} label="Close" disabled={!sheet.view} onClick={() => run("sheetView", { what: "close" })} /></Col>
      <Sep />
      <Big art={<Sym id="normal" />} label="Normal" active={!view.pages} onClick={() => run("show", "pages", false)} />
      <Big art={<Sym id="pageBreak" />} label="Page Break|Preview" active={Boolean(view.pages)} onClick={() => run("show", "pages", true)} />
      <Sep />
      <div className="flex h-[66px] shrink-0 flex-col items-center justify-between self-center px-1 py-1">
        <select aria-label="Zoom" value={Math.round(view.zoom * 100)} onChange={(event) => run("zoom", Number(event.target.value) / 100)} className={select}>{[...new Set([50, 75, 90, 100, 125, 150, 175, 200, Math.round(view.zoom * 100)])].sort((a, b) => a - b).map((zoom) => <option key={zoom} value={zoom}>{zoom}%</option>)}</select>
        <span className="text-[12px]">Zoom</span>
      </div>
      <Sep />
      <BigMenu art={<Sym id="halfTone" />} label="Interface|Theme">{(close) => [["system", "Same as system"], ["light", "Light"], ["white", "White"], ["dark", "Dark"]].map(([id, name]) => <Item key={id} active={(view.theme || "light") === id} onClick={() => { close(); run("show", "theme", id); }}>{name}</Item>)}</BigMenu>
      <Big art={<Sym id="halfTone" />} label="Switch|Background" disabled={!x.dark} active={Boolean(x.dark && view.darkCells)} onClick={() => run("show", "darkCells", !view.darkCells)} />
      <Sep />
      <BigMenu art={<Sym id="freeze" />} label="Freeze|Panes">{(close) => <>{[["here", "Freeze panes here"], ["row", "Freeze top row"], ["col", "Freeze first column"], ["none", "Unfreeze panes"]].map(([kind, name]) => <Item key={kind} onClick={pick(close, run, "freeze", kind)}>{name}</Item>)}</>}</BigMenu>
      <Sep />
      <Col className="-mx-0.5">{show("bar", "Formula Bar")}{show("headings", "Headings")}</Col>
      <Col className="-mx-0.5"><Tick label="Gridlines" checked={sheet.gridlines !== false} onChange={() => run("gridlines")} /><Tick label="Show Zeros" checked={sheet.zeros !== false} onChange={() => run("zeros")} /></Col>
      <Sep />
      <Col className="-mx-0.5">{show("toolbar", "Always Show Toolbar")}{show("combine", "Combine Sheet and Status Bars")}</Col>
      <Col className="-mx-0.5">{show("left", "Left Panel")}{show("right", "Right Panel")}</Col>
      <Sep />
      <Big art={<Sym id="macros" />} label="Macros" onClick={() => run("panel", "macros")} />
      <Col><Line art={<Sym id="record" size={18} />} label={x.recording ? "Stop recording" : "Record macro"} active={x.recording} onClick={x.record} /><Line art={<Sym id="pause" size={18} />} label={x.paused ? "Resume recording" : "Pause recording"} disabled={!x.recording} onClick={x.pause} /></Col>
    </>
  );
}

const PLUGINS = [["jitsi", "Jitsi"], ["photo", "Photo|Editor"], ["typograf", "Typograf"], ["languagetool", "LanguageTool"], ["thesaurus", "Thesaurus"], ["deepl", "DeepL"]];
export function PluginsTab({ x }) {
  const { run, off, setOff } = x;
  return (
    <>
      <BigMenu art={<Sym id="plugin" />} label="Plugin|Manager">{() => <div className="w-[230px]"><p className="px-2 py-1 text-[12px] text-[#666]">Choose which plugins show here.</p>{PLUGINS.map(([id, name]) => <div key={id} className="px-1"><Tick label={name.replace("|", " ")} checked={!off.includes(id)} onChange={(on) => setOff(on ? off.filter((item) => item !== id) : [...off, id])} /></div>)}</div>}</BigMenu>
      <BigMenu art={<Sym id="toggles" />} label="Background|plugins">{() => <div className="w-[250px] px-1"><Tick label="Proofread while I type" checked={x.proofing} onChange={x.toggleProof} /><Tick label="Tidy typography while I type" checked={Boolean(x.view.tidy)} onChange={(on) => run("show", "tidy", on)} /></div>}</BigMenu>
      <Sep />
      {PLUGINS.filter(([id]) => !off.includes(id)).map(([id, name]) => <Big key={id} art={PLUGIN_ART[id]} label={name} onClick={() => run("panel", `plugin:${id}`)} />)}
    </>
  );
}

export function AiTab({ x }) {
  return (
    <>
      <Big icon={AiMark} label="Ask about|this sheet" onClick={() => x.run("panel", "ai")} />
      <Sep />
      {[["formula", Calculator, "Write a|formula"], ["explain", Lightbulb, "Explain|formula"], ["insights", BarChart3, "Find|insights"], ["fix", WandSparkles, "Clean up|data"], ["table", Table2, "Make a|table"], ["smartart", Network, "SmartArt|from cells"]].map(([task, icon, label]) => <Big key={task} icon={icon} label={label} disabled={x.busy} onClick={() => x.ask(task)} />)}
    </>
  );
}
