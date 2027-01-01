import { useId, type FormEventHandler, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useReturnFocus } from "@/lib/focus";
import { cn } from "@/lib/utils";

type DialogProps = {
  title: string;
  /** What the main button does: "Add contact" or "Save". */
  action: string;
  isSaving: boolean;
  /** A problem that isn't with one field. */
  problem?: string;
  onSubmit: FormEventHandler;
  onClose: () => void;
  children?: ReactNode;
};

/** A form in a dialog over the current screen (A3). */
export function FormDialog({ title, action, isSaving, problem, onSubmit, onClose, children }: DialogProps) {
  const returnFocus = useReturnFocus();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        // A click beside the dialog would lose what was typed
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="grid gap-4">
          {children}
          <FormProblem message={problem} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const FormProblem = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="rounded-md bg-alert px-3 py-2 font-medium text-white">
      {message}
    </p>
  ) : null;

export type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

type FieldProps = {
  label: string;
  error?: string;
  /** Shown beside the label. */
  note?: ReactNode;
  className?: string;
  children: (control: ControlProps) => ReactNode;
};

/** A label, its control, and what's wrong with it, right below. */
export function Field({ label, error, note, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const errorId = `${id}-error`;
  const described = [note && noteId, error && errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <div className="flex h-[18px] items-center gap-2 leading-tight">
        <Label htmlFor={id} className="leading-tight">
          {label}
        </Label>
        {note && (
          <span id={noteId} className="text-ink-2">
            {note}
          </span>
        )}
      </div>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": described })}
      {error && (
        <p id={errorId} className="text-[13px] font-medium text-alert-ink">
          {error}
        </p>
      )}
    </div>
  );
}
