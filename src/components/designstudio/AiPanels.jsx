import { useState } from "react";
import AiMark from "@/components/reflectiq/AiMark";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Clapperboard, Loader2, Send, Timer, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Field, IconButton, PillButton, inputClass } from "@/components/designstudio/ui";
import { generateIllustration } from "@/lib/studio-fns";
import { planStoryboard, studioAssist } from "@/lib/studio-ai-fns";
import { aiAspect, appendStoryboard } from "@/lib/studio/generate";
import { useBrand } from "@/lib/studio/brand";
import { RATIOS, projectDuration } from "@/lib/studio/project";
import { cn } from "@/lib/utils";

// The kit the studio paints with, sent so the assistant can match it.
const kitOf = (brand) => ({ colors: (brand.colors || []).slice(0, 6), heading: brand.heading || "", body: brand.body || "" });

const MODELS = [
  { id: "stock", label: "Stock footage storyboard", hint: "Matches real footage to each scene" },
  { id: "ai", label: "AI picture scenes", hint: "Paints a picture for each scene" },
];

const DURATIONS = [8, 10, 15, 20, 30];

function Select({ value, onChange, children, icon: Icon }) {
  return (
    <span className="relative block">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f6f78]" aria-hidden="true" />}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputClass, "h-10 cursor-pointer appearance-none bg-[#f6f6f8] pr-8 font-medium", Icon && "pl-9")}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f6f78]" aria-hidden="true" />
    </span>
  );
}

export function TextToVideo({ project, onRatio, onResult }) {
  const plan = useServerFn(planStoryboard);
  const paint = useServerFn(generateIllustration);
  const [brand] = useBrand();
  const [prompt, setPrompt] = useState(
    "Create a high-energy sports video with a vibrant and dynamic atmosphere. Show athletes running, jumping and training, captured in cinematic slow motion and fast cuts."
  );
  const [model, setModel] = useState("stock");
  const [seconds, setSeconds] = useState(10);
  const [music, setMusic] = useState(true);
  const [busy, setBusy] = useState(false);

  const scenes = Math.min(8, Math.max(2, Math.round(seconds / 3.5)));

  const generate = async () => {
    setBusy(true);
    try {
      const planned = await plan({ data: { prompt, scenes } });
      const result = await appendStoryboard(project, {
        scenes: planned.scenes,
        mode: model,
        seconds,
        music,
        makePicture: async (words) => {
          const picture = await paint({
            data: {
              prompt: `${words}. Cinematic frame for a video`,
              style: "cinematic",
              aspect: aiAspect(project.ratio),
              brand: kitOf(brand),
            },
          });
          return picture?.url || "";
        },
      });
      onResult(result.project, result.firstId);
      toast.success(
        planned.ai
          ? `Added ${planned.scenes.length} scenes to the timeline`
          : `Added ${planned.scenes.length} scenes — the AI writer was busy, so your own words became the captions`
      );
    } catch (error) {
      toast.error(error?.message || "We couldn't build that video. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
        <Field label="Description">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={6}
            maxLength={1500}
            className={cn(inputClass, "resize-none bg-[#f6f6f8] leading-relaxed")}
            placeholder="Describe the video you want to make…"
          />
        </Field>

        <Field label="Model">
          <Select value={model} onChange={setModel} icon={Clapperboard}>
            {MODELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <span className="mt-1 block text-[11px] text-[#8a8a93]">{MODELS.find((item) => item.id === model).hint}</span>
        </Field>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-[#141418]">Ratio</span>
          <div className="flex gap-1 rounded-xl bg-[#f6f6f8] p-1">
            {RATIOS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onRatio(item.id)}
                className={cn(
                  "flex-1 rounded-lg py-1.5 text-[12px] font-medium",
                  project.ratio === item.id ? "bg-white text-[#141418] shadow-sm" : "text-[#6f6f78] hover:text-[#141418]"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Duration">
          <Select value={String(seconds)} onChange={(value) => setSeconds(Number(value))} icon={Timer}>
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {value}s
              </option>
            ))}
          </Select>
        </Field>

        <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#141418]">
          <input type="checkbox" checked={music} onChange={(event) => setMusic(event.target.checked)} className="h-3.5 w-3.5 accent-[#141418]" />
          Add background music
        </label>
      </div>

      <div className="mt-3 flex shrink-0 items-center justify-between border-t border-[#eeeef0] pt-3">
        <span className="text-[11.5px] text-[#6f6f78]">
          {scenes} scenes · adds to the timeline
        </span>
        <PillButton dark onClick={generate} disabled={busy || prompt.trim().length < 8} className="h-9 px-4">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <AiMark className="h-3.5 w-3.5" />}
          {busy ? "Building…" : "Generate"}
        </PillButton>
      </div>
    </div>
  );
}

const STYLES = [
  ["cinematic", "Cinematic"],
  ["watercolour", "Watercolour"],
  ["vector", "Flat vector"],
  ["papercut", "Paper cut"],
  ["lineart", "Line art"],
  ["engraving", "Vintage engraving"],
];
const IMAGE_RATIOS = [
  ["16:9", "Landscape 16:9"],
  ["1:1", "Square 1:1"],
  ["4:5", "Portrait 4:5"],
  ["9:16", "Story 9:16"],
  ["2:3", "Tall 2:3"],
];

export function TextToImage({ onAdd }) {
  const paint = useServerFn(generateIllustration);
  const [brand] = useBrand();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("cinematic");
  const [aspect, setAspect] = useState("16:9");
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState(null);

  const generate = async () => {
    setBusy(true);
    try {
      const result = await paint({ data: { prompt, style, aspect, brand: kitOf(brand) } });
      if (!result?.url) throw new Error("The picture didn't come back. Try again.");
      setImage(result.url);
      onAdd(result.url, prompt, false);
    } catch (error) {
      toast.error(error?.message || "We couldn't make that picture.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
        <Field label="Describe the picture">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={4}
            maxLength={800}
            placeholder="A sprinter at sunrise on a red running track, golden light"
            className={cn(inputClass, "resize-none bg-[#f6f6f8] leading-relaxed")}
          />
        </Field>
        <Field label="Style">
          <Select value={style} onChange={setStyle} icon={Wand2}>
            {STYLES.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Shape">
          <Select value={aspect} onChange={setAspect}>
            {IMAGE_RATIOS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {image && (
          <div>
            <img src={image} alt="Generated" className="w-full rounded-xl border border-[#e8e8eb]" />
            <p className="mt-1.5 text-[11.5px] text-[#6f6f78]">Saved to your media and added to the timeline.</p>
          </div>
        )}
      </div>
      <div className="mt-3 flex shrink-0 justify-end border-t border-[#eeeef0] pt-3">
        <PillButton dark onClick={generate} disabled={busy || prompt.trim().length < 8} className="h-9 px-4">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <AiMark className="h-3.5 w-3.5" />}
          {busy ? "Painting…" : "Generate"}
        </PillButton>
      </div>
    </div>
  );
}

const QUICK = [
  "Write a punchy hook for this video",
  "Suggest a caption for each scene",
  "Give me five title ideas",
  "Write a 30-second script",
];

function summary(project) {
  const texts = [];
  project.tracks.forEach((track) => track.clips.forEach((clip) => clip.type === "text" && texts.push(clip.text)));
  return `"${project.name}", ${project.ratio} canvas, ${Math.round(projectDuration(project))}s long. On-screen text: ${texts.slice(0, 8).join(" | ") || "none yet"}.`;
}

export function Assistant({ project, onAddText }) {
  const ask = useServerFn(studioAssist);
  const [brand] = useBrand();
  const [messages, setMessages] = useState([
    { role: "ai", text: "Hi! I can write hooks, captions and scripts for this design — and drop them straight onto the canvas.", lines: [] },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (text) => {
    const prompt = String(text ?? draft).trim();
    if (!prompt || busy) return;
    setDraft("");
    setMessages((list) => [...list, { role: "me", text: prompt, lines: [] }]);
    setBusy(true);
    try {
      const result = await ask({ data: { prompt, context: summary(project), brand: kitOf(brand) } });
      setMessages((list) => [...list, { role: "ai", text: result.reply || "Here you go.", lines: result.lines || [] }]);
    } catch (error) {
      setMessages((list) => [
        ...list,
        { role: "ai", text: error?.message || "I couldn't answer just now — please try again in a moment.", lines: [] },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
        {messages.map((message, index) => (
          <div key={index} className={cn("flex", message.role === "me" && "justify-end")}>
            <div
              className={cn(
                "max-w-[92%] rounded-2xl px-3 py-2 text-[12.5px] leading-relaxed",
                message.role === "me" ? "bg-[#141418] text-white" : "bg-[#f3f3f5] text-[#141418]"
              )}
            >
              <p className="whitespace-pre-wrap">{message.text}</p>
              {message.lines.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {message.lines.map((line, i) => (
                    <li key={i} className="flex items-start justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5">
                      <span className="text-[12px]">{line}</span>
                      <button type="button" onClick={() => onAddText(line)} className="shrink-0 text-[11px] font-semibold text-[#1a8fa3] hover:underline">
                        Add
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-[12px] text-[#6f6f78]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
          </div>
        )}
      </div>

      <div className="mt-2 flex shrink-0 flex-wrap gap-1.5">
        {QUICK.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => send(item)}
            disabled={busy}
            className="rounded-full border border-[#e8e8eb] px-2.5 py-1 text-[11px] text-[#2a2a30] hover:bg-[#f3f3f5] disabled:opacity-50"
          >
            {item}
          </button>
        ))}
      </div>
      <form
        className="mt-2 flex shrink-0 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask for ideas, captions, a script…"
          aria-label="Ask the assistant"
          maxLength={1200}
          className={cn(inputClass, "h-10 flex-1 bg-[#f6f6f8]")}
        />
        <IconButton label="Send" type="submit" disabled={busy || !draft.trim()} className="h-10 w-10 border-0 bg-[#141418] text-white hover:bg-[#2a2a30]">
          <Send className="h-4 w-4" />
        </IconButton>
      </form>
    </div>
  );
}
