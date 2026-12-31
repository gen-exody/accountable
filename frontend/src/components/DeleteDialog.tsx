import { toast } from "sonner";
import { messageOf } from "@/api/client";
import { useDelete, useRecord, type RecordKind } from "@/api/hooks";
import type { ActivityEntry } from "@/api/types";
import { FormProblem } from "@/components/FormDialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/lib/focus";
import { deleteMessage } from "@/lib/wording";

type Props = {
  title: string;
  /** What will happen. Not there yet while the numbers are being loaded. */
  message: string | undefined;
  problem: string | undefined;
  isDeleting: boolean;
  onDelete: () => void;
  onClose: () => void;
  /** Loads the numbers again. Only there when they couldn't be loaded, and then it's in the place of Delete (A5). */
  retry?: { onRetry: () => void; isRetrying: boolean };
};

/** Asks first and says what will happen, using real numbers (X1 to X4). */
function DeleteDialog({ title, message, problem, isDeleting, onDelete, onClose, retry }: Props) {
  const returnFocus = useReturnFocus();
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent onCloseAutoFocus={returnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription className="min-h-5 text-ink">{message}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormProblem message={problem} />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          {/* The keys make them two buttons, so the keyboard isn't left on Delete after Try again */}
          {retry ? (
            <Button key="retry" disabled={retry.isRetrying} onClick={retry.onRetry}>
              Try again
            </Button>
          ) : (
            <Button key="delete" variant="destructive" disabled={!message || isDeleting} onClick={onDelete}>
              Delete
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type RecordProps = {
  kind: RecordKind;
  record: { id: number; name: string };
  onClose: () => void;
  /** After it's gone, such as to leave its page. */
  onDeleted?: () => void;
};

export function DeleteRecordDialog({ kind, record, onClose, onDeleted }: RecordProps) {
  // The counts come from the record's own address
  const { data, error, isFetching, refetch } = useRecord(kind, record.id);
  const remove = useDelete(kind);
  const problem = remove.error ?? error;

  return (
    <DeleteDialog
      title={`Delete ${record.name}?`}
      message={data && (deleteMessage[kind] as (record: typeof data) => string)(data)}
      problem={problem ? messageOf(problem) : undefined}
      isDeleting={remove.isPending}
      retry={error && !data ? { onRetry: () => void refetch(), isRetrying: isFetching } : undefined}
      onClose={onClose}
      onDelete={() =>
        remove.mutate(record.id, {
          onSuccess: () => {
            toast.success(`${record.name} deleted`);
            onClose();
            onDeleted?.();
          },
        })
      }
    />
  );
}

export function DeleteActivityDialog({ activity, onClose }: { activity: ActivityEntry; onClose: () => void }) {
  const remove = useDelete("activities");
  return (
    <DeleteDialog
      title={`Delete this ${activity.type.toLowerCase()}?`}
      message={deleteMessage.activity(activity.follow_up_date !== null)}
      problem={remove.error ? messageOf(remove.error) : undefined}
      isDeleting={remove.isPending}
      onClose={onClose}
      onDelete={() =>
        remove.mutate(activity.id, {
          onSuccess: () => {
            toast.success(`${activity.type} deleted`);
            onClose();
          },
        })
      }
    />
  );
}
