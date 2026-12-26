import { Calculator, Sigma, Star } from "lucide-react";
import { Big, BigMenu, Col, Item, MiniMenu, Sep, miniClass } from "@/components/slides/studio/ui";
import { FUNCTIONS } from "@/lib/sheet/functions";
import { Sym } from "./art";
import { NamesMenu } from "./HomeTab";
import { SUMS, pick } from "./shared";

export const Line = ({ art, label, onClick, active, disabled }) => <button type="button" disabled={disabled} aria-pressed={active} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className={miniClass(active, "justify-start gap-2 px-1.5 text-[12.5px]")}>{art}{label}</button>;

function FnMenu({ x, art, icon, label, names }) {
  return (
    <BigMenu art={art} icon={icon} label={label} className="w-[290px]">
      {(close) => <>{names.length === 0 && <p className="p-2 text-[12.5px] text-[#666]">Functions you use will be listed here.</p>}{names.map((item) => <Item key={item.name} title={item.usage} onClick={() => { close(); x.useFunction(item.name); }}><b className="font-semibold">{item.name}</b><span className="block text-[11px] leading-snug text-[#5b6475]">{item.hint}</span></Item>)}<Item onClick={pick(close, x.run, "panel", "functions")}>All functions…</Item></>}
    </BigMenu>
  );
}

export default function FormulaTab({ x }) {
  const { run } = x;
  const of = (...kinds) => FUNCTIONS.filter((item) => kinds.includes(item.category));
  return (
    <>
      <Big art={<Sym id="fx" />} label="Function" onClick={() => run("panel", "functions")} />
      <Sep />
      <BigMenu icon={Sigma} label="AutoSum">{(close) => SUMS.map(([fn, name]) => <Item key={fn} onClick={pick(close, run, "autoSum", fn)}>{name}</Item>)}</BigMenu>
      <FnMenu x={x} icon={Star} label="Recently|used" names={x.recent.map((name) => FUNCTIONS.find((item) => item.name === name)).filter(Boolean)} />
      <FnMenu x={x} art={<Sym id="money" />} label="Financial" names={of("Finance")} />
      <FnMenu x={x} art={<Sym id="logic" />} label="Logical" names={of("Logic")} />
      <FnMenu x={x} art={<Sym id="letter" />} label="Text &|Data" names={of("Text")} />
      <FnMenu x={x} art={<Sym id="dates" />} label="Date &|Time" names={of("Dates")} />
      <FnMenu x={x} art={<Sym id="lookup" />} label="Lookup &|Reference" names={of("Lookup")} />
      <FnMenu x={x} art={<Sym id="maths" />} label="Math &|Trig" names={of("Maths")} />
      <FnMenu x={x} art={<Sym id="dots" />} label="More|functions" names={of("Statistics", "Checks")} />
      <Sep />
      <BigMenu art={<Sym id="tag" />} label="Named|ranges">{(close) => <NamesMenu x={x} close={close} />}</BigMenu>
      <Sep />
      <Col><Line art={<Sym id="tracein" size={17} />} label="Trace Precedents" onClick={() => x.trace("in")} /><Line art={<Sym id="traceout" size={17} />} label="Trace Dependents" onClick={() => x.trace("out")} /></Col>
      <Col className="ml-2"><MiniMenu label="Remove arrows" art={<Sym id="untrace" size={17} />} text="Remove Arrows">{(close) => [["all", "Remove arrows"], ["in", "Remove precedent arrows"], ["out", "Remove dependent arrows"]].map(([way, name]) => <Item key={way} disabled={!x.arrows.length} onClick={() => { close(); x.untrace(way); }}>{name}</Item>)}</MiniMenu><Line art={<Sym id="fx" size={17} />} label="Show Formulas" active={x.view.formulas} onClick={() => run("formulas")} /></Col>
      <Big art={<Sym id="watch" />} label="Watch|Window" onClick={() => run("panel", "watch")} />
      <Sep />
      <BigMenu icon={Calculator} label="Calculation">{(close) => <><Item hint="F9" onClick={pick(close, run, "calculate")}>Calculate workbook</Item><Item active={!x.doc.manual} onClick={pick(close, run, "manual", false)}>Automatic</Item><Item active={Boolean(x.doc.manual)} onClick={pick(close, run, "manual", true)}>Manual</Item><Item onClick={pick(close, run, "panel", "errors")}>Check for errors{x.errors ? ` (${x.errors})` : ""}</Item></>}</BigMenu>
    </>
  );
}
