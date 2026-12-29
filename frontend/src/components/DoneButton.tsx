import { Check } from "lucide-react";
import { toast } from "sonner";
import { messageOf } from "@/api/client";
import { useSave } from "@/api/hooks";
import type { ActivityEntry } from "@/api/types";
import { cn } from "@/lib/utils";

type Props = {
  activity: ActivityEntry;
  /** As soon as it's clicked, before it's saved. */
  onChange?: (done: boolean) => void;
};

/** Marks a follow-up done, and back to not done (T5). */
export function DoneButton({ activity, onChange }: Props) {
  const save = useSave<ActivityEntry, { done: boolean }>("activities");
  // The tick changes at once. If the save fails, it goes back (A5).
  const done = save.isPending ? save.variables.values.done : activity.done;

  async function change() {
    onChange?.(!done);
    try {
      const saved = await save.mutateAsync({ id: activity.id, values: { done: !done } });
      toast.success(saved.done ? "Follow-up marked done" : "Follow-up marked not done");
    } catch (error) {
      toast.error(messageOf(error));
    }
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Done: ${activity.description}`}
      title={done ? "Mark not done" : "Mark done"}
      // Not disabled while it's saving, because that would lose the keyboard's place
      onClick={() => !save.isPending && void change()}
      className={cn(
        "grid size-5 flex-none place-items-center rounded-full border-2 transition-colors",
        done ? "border-green-ink bg-green-ink text-white" : "border-field text-transparent hover:border-green-ink hover:text-green-ink",
      )}
    >
      <Check aria-hidden className="size-3" strokeWidth={3.5} />
    </button>
  );
}
