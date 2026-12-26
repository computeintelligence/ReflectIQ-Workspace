import GlobalSearch from "@/components/shell/GlobalSearch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function SearchDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[22%] max-w-xl translate-y-0 overflow-visible rounded-[28px] border-0 p-5">
        <DialogTitle className="text-[15px] font-medium">Search your workspace</DialogTitle>
        <DialogDescription className="sr-only">Find a file by its name.</DialogDescription>
        <GlobalSearch autoFocus onOpened={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
