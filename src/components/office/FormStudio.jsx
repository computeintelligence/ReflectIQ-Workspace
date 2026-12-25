import { useEffect, useRef, useState } from "react";
import { LayoutTemplate, Trash2 } from "lucide-react";
import { toast } from "sonner";
import FormBuilder from "@/components/forms/FormBuilder";
import FormTemplates from "@/components/office/FormTemplates";
import CommandPalette, { useCommandShortcut } from "@/components/studio/CommandPalette";
import EditorMenuBar from "@/components/studio/EditorMenuBar";
import ReflectIQButton from "@/components/reflectiq/ReflectIQButton";
import ProofreadButton from "@/components/proof/ProofreadButton";
import ProofPanel from "@/components/proof/ProofPanel";
import useProofread from "@/hooks/useProofread";
import useReflectIQStudio from "@/hooks/useReflectIQStudio";
import { Button } from "@/components/ui/button";

// The question types a form can hold, in the order Google Forms lists them.
const QUESTION_TYPES = [
  { label: "Short answer", type: "textfield" },
  { label: "Paragraph", type: "textarea" },
  { label: "Multiple choice", type: "radio" },
  { label: "Checkboxes", type: "selectboxes" },
  { label: "Dropdown", type: "select" },
  { label: "Date", type: "day" },
  { label: "Number", type: "number" },
  { label: "Email", type: "email" },
];

const OPTIONS = ["radio", "select", "selectboxes"];

// The form studio: the builder, plus a template gallery that seeds it. Picking a
// template remounts the builder so the new fields appear immediately.
export default function FormStudio({ file, save }) {
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [seed, setSeed] = useState(0);
  const [proofOpen, setProofOpen] = useState(false);

  useCommandShortcut(setPalette);
  const timer = useRef(null);
  const pendingSchema = useRef(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  const count = file.snapshot?.components?.length || 0;

  useEffect(() => {
    if (!count) setOpen(true);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      // Leaving the studio inside the debounce window must not drop the edit:
      // write the last schema the builder handed over instead of discarding it.
      const pending = pendingSchema.current;
      pendingSchema.current = null;
      if (pending) saveRef.current?.({ snapshot: pending });
    };
    // Only the form that is empty when it opens gets the gallery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every change in the builder lands here; the write waits for a pause in the
  // typing so a sentence is not one request per letter.
  const saveSchema = (schema) => {
    pendingSchema.current = schema;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const next = pendingSchema.current;
      timer.current = null;
      pendingSchema.current = null;
      if (next) saveRef.current?.({ snapshot: next });
    }, 900);
  };

  // The schema as it stands right now: what is waiting on the debounce is newer
  // than the saved record, and a direct write must build on it.
  const latestSchema = () => pendingSchema.current || file.snapshot || { display: "form", components: [] };

  // A write the page asked for right now (a template, a new question) replaces
  // whatever the debounce was holding, so an older schema can't land last.
  const saveNow = async (patch) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pendingSchema.current = null;
    await saveRef.current?.(patch);
  };

  const applyTemplate = async (schema) => {
    await saveNow({ snapshot: schema });
    setSeed((current) => current + 1);
    setOpen(false);
    toast.success("Template applied");
  };

  const addQuestion = async (type) => {
    const current = latestSchema();
    const number = (current.components?.length || 0) + 1;
    const component = {
      type,
      key: `question${number}`,
      label: `Question ${number}`,
      input: true,
      ...(OPTIONS.includes(type)
        ? {
            dataSrc: "values",
            data: {
              values: [
                { label: "Option 1", value: "option1" },
                { label: "Option 2", value: "option2" },
              ],
            },
          }
        : {}),
    };
    const schema = {
      ...current,
      display: "form",
      components: [...(current.components || []), component],
    };
    await saveNow({ snapshot: schema });
    setSeed((currentSeed) => currentSeed + 1);
    toast.success("Question added");
  };

  // ReflectIQ writes fields one per line: "Label | type | option, option".
  const appendFields = async (text) => {
    const types = ["textfield", "textarea", "radio", "selectboxes", "select", "day", "number", "email", "checkbox"];
    const choiceTypes = ["radio", "selectboxes", "select"];
    const current = latestSchema();
    const base = current.components?.length || 0;

    const components = String(text)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [rawLabel, rawType, rawOptions] = line.split("|").map((part) => (part || "").trim());
        const type = types.includes(String(rawType).toLowerCase()) ? String(rawType).toLowerCase() : "textfield";
        const number = base + index + 1;
        const component = {
          type,
          key: `question${number}`,
          label: rawLabel || `Question ${number}`,
          input: true,
        };
        if (choiceTypes.includes(type)) {
          const values = (rawOptions || "Option 1, Option 2")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);
          component.dataSrc = "values";
          component.data = {
            values: values.map((value, i) => ({ label: value, value: `option${i + 1}` })),
          };
        }
        return component;
      });

    if (!components.length) return;

    await saveNow({
      snapshot: {
        ...current,
        display: "form",
        components: [...(current.components || []), ...components],
      },
    });
    setSeed((currentSeed) => currentSeed + 1);
    toast.success("ReflectIQ added the fields");
  };

  // The form bot reads the question labels and their choices, so a typo or a
  // confusing question is caught before the form is shared.
  const proofText = (file.snapshot?.components || [])
    .map(
      (component) =>
        `${component.label || component.key}${
          component.data?.values?.length
            ? ` — options: ${component.data.values.map((value) => value.label).join(", ")}`
            : ""
        }`
    )
    .join("\n");

  const proof = useProofread({ mode: "form", title: file.title, content: proofText });

  // Which field the issue sits on: the key the bot named when that field really
  // holds the words, otherwise the first field that does.
  const fieldFor = (issue) => {
    const quote = String(issue.original || "").trim();
    const holds = (component) =>
      quote &&
      (String(component.label || "").includes(quote) ||
        (component.data?.values || []).some((value) => String(value.label || "").includes(quote)));
    const components = latestSchema().components || [];
    const named = components.findIndex((component) => component.key === issue.where && holds(component));
    return named !== -1 ? named : components.findIndex(holds);
  };

  const fixProof = async (issue) => {
    const quote = String(issue.original || "").trim();
    if (!quote || !issue.suggestion) return;
    const at = fieldFor(issue);
    if (at === -1) return;
    const swap = (text) => String(text || "").replace(quote, issue.suggestion);
    const current = latestSchema();
    const components = current.components || [];
    await saveNow({
      snapshot: {
        ...current,
        components: components.map((component, i) =>
          i === at
            ? {
                ...component,
                label: swap(component.label),
                ...(component.data?.values
                  ? {
                      data: {
                        ...component.data,
                        values: component.data.values.map((value) => ({ ...value, label: swap(value.label) })),
                      },
                    }
                  : {}),
              }
            : component
        ),
      },
    });
    setSeed((currentSeed) => currentSeed + 1);
    proof.dismiss(issue.id);
    toast.success("Fixed");
  };

  useReflectIQStudio({
    studio: "form",
    label: "this form",
    insertLabel: "Add fields to form",
    getContext: () =>
      `Form with ${count} fields: ${(file.snapshot?.components || [])
        .map((component) => `${component.label || component.key} (${component.type})`)
        .join(", ")}`,
    onInsert: appendFields,
  });

  const menus = [
    {
      label: "Add question",
      items: QUESTION_TYPES.map((item) => ({ label: item.label, onSelect: () => addQuestion(item.type) })),
    },
    {
      label: "Form",
      items: [
        { label: "Templates…", icon: LayoutTemplate, onSelect: () => setOpen(true) },
        { separator: true },
        {
          label: "Clear all fields",
          icon: Trash2,
          onSelect: () => applyTemplate({ display: "form", components: [] }),
        },
      ],
    },
  ];

  const commands = [
    ...QUESTION_TYPES.map((item) => ({
      label: `Add a ${item.label.toLowerCase()} question`,
      run: () => addQuestion(item.type),
    })),
    { label: "Browse form templates", icon: LayoutTemplate, run: () => setOpen(true) },
  ];

  return (
    <div className="space-y-3">
      <ReflectIQButton variant="floating" />

      <EditorMenuBar
        menus={menus}
        onSearch={() => setPalette(true)}
        className="rounded-lg border"
        actions={
          <ProofreadButton
            enabled={proof.enabled}
            onToggle={proof.toggle}
            count={proof.issues.length}
            checking={proof.checking}
            onOpen={() => setProofOpen(true)}
          />
        }
      />

      <ProofPanel
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        mode="form"
        issues={proof.issues}
        checking={proof.checking}
        error={proof.error}
        onFix={fixProof}
        onIgnore={(issue) => proof.dismiss(issue.id)}
      />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          {count ? `${count} fields on this form` : "No fields yet — pick a template or drag one in"}
        </p>
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="h-9 rounded-lg border-line text-xs font-semibold"
        >
          <LayoutTemplate className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Templates
        </Button>
      </div>

      <div key={seed} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <FormBuilder
          schema={file.snapshot}
          onChange={saveSchema}
          title={file.title}
          description={file.description}
          onMeta={save}
        />
      </div>

      <FormTemplates open={open} onOpenChange={setOpen} onPick={applyTemplate} />

      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        commands={commands}
        placeholder="Search form commands, templates and files…"
      />

      <p className="text-xs text-ink-muted">
        Add a question, set which ones are required, then share the link. Answers are saved in this app — no
        outside form service is involved.
      </p>
    </div>
  );
}