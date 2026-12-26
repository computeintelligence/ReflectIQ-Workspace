import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function DeleteDialog({ items, onClose, onConfirm }) {
  const one = items.length === 1;
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl border-line bg-surface">
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words font-medium">{one ? `Delete “${items[0].name}”?` : `Delete ${items.length} automations?`}</AlertDialogTitle>
          <AlertDialogDescription>{one ? "It stops running at once, and its run history is deleted too." : "They stop running at once, and their run history is deleted too."} This can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">{one ? "Keep it" : "Keep them"}</AlertDialogCancel>
          <AlertDialogAction onClick={() => onConfirm(items)} className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
