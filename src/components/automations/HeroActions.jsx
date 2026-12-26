import { useRef } from "react";
import { FileUp, Loader2, MoreHorizontal, Plus } from "lucide-react";
import { HERO_BUTTON } from "@/components/PageHero";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function HeroActions({ create, importFile }) {
  const picker = useRef(null);
  return (
    <>
      <Button onClick={() => create.mutate({ name: "Untitled automation" })} disabled={create.isPending} className={HERO_BUTTON}>
        {create.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
        New automation
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger disabled={importFile.isPending} aria-label="More ways to add an automation" title="More" className="round-button h-11 w-11">
          {importFile.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-2xl border-line bg-surface p-1.5">
          <DropdownMenuItem onSelect={() => picker.current?.click()}><FileUp className="mr-2 h-4 w-4" strokeWidth={1.6} aria-hidden="true" /> Import from file</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="Automation file"
        className="hidden"
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = "";
          if (file) importFile.mutate(file);
        }}
      />
    </>
  );
}
