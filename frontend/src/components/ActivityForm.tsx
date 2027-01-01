import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, type ReactNode } from "react";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { useSave } from "@/api/hooks";
import type { ActivityEntry, ActivityType } from "@/api/types";
import { Field, FormDialog, FormProblem } from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { changedFields } from "@/lib/changes";
import { localDateTime } from "@/lib/format";
import { showProblems } from "@/lib/save-form";
import { activitySchema } from "@/lib/schemas";

const TYPES: ActivityType[] = ["Note", "Call", "Email"];

type Typed = z.input<typeof activitySchema>;
type Checked = z.output<typeof activitySchema>;
type Form = UseFormReturn<Typed, unknown, Checked>;

const useActivityForm = (defaultValues: () => Typed): Form =>
  useForm<Typed, unknown, Checked>({ resolver: zodResolver(activitySchema), defaultValues: defaultValues() });

function Fields({ form, title, children }: { form: Form; title?: string; children?: ReactNode }) {
  const { errors } = form.formState;
  return (
    <>
      <div className="flex items-center justify-between">
        {title && <h2>{title}</h2>}
        <fieldset className="flex gap-1 rounded-lg bg-page p-1">
          <legend className="sr-only">Type</legend>
          {TYPES.map((type) => (
            <label
              key={type}
              className="cursor-pointer rounded-md px-3.5 py-1 font-medium text-ink-2 transition-colors hover:text-ink has-checked:bg-inverse has-checked:text-on-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input type="radio" value={type} className="sr-only" {...form.register("type")} />
              {type}
            </label>
          ))}
        </fieldset>
      </div>
      <Field label="Description" error={errors.description?.message}>
        {(control) => <Textarea {...control} rows={3} {...form.register("description")} />}
      </Field>
      <div className="flex items-start gap-4">
        <Field label="When it happened" error={errors.happened_at?.message} className="flex-1">
          {(control) => (
            <Input
              {...control}
              type="datetime-local"
              className="num"
              max="9999-12-31T23:59"
              {...form.register("happened_at")}
            />
          )}
        </Field>
        <Field label="Follow-up date" note="Optional" error={errors.follow_up_date?.message} className="flex-1">
          {(control) => (
            <Input {...control} type="date" className="num" max="9999-12-31" {...form.register("follow_up_date")} />
          )}
        </Field>
        {children}
      </div>
    </>
  );
}

/** Logs a note, call or email on a contact or a deal, right on its page (T1). */
export function ActivityForm({ on }: { on: { contact_id: number } | { deal_id: number } }) {
  const save = useSave<ActivityEntry>("activities");
  const empty = (): Typed => ({
    type: "Note",
    description: "",
    happened_at: localDateTime(new Date()),
    follow_up_date: "",
    done: false,
  });
  const form = useActivityForm(empty);
  const type = useWatch({ control: form.control, name: "type" });
  // Read here so that React Hook Form keeps track of it
  const isTimeChanged = Boolean(form.formState.dirtyFields.happened_at);

  // The time stays at now until it's changed, however long the page has been open
  useEffect(() => {
    if (isTimeChanged) return;
    const timer = setInterval(() => form.resetField("happened_at", { defaultValue: localDateTime(new Date()) }), 5_000);
    return () => clearInterval(timer);
  }, [form, isTimeChanged]);

  const submit = form.handleSubmit(async ({ type, description, happened_at, follow_up_date }) => {
    try {
      const values = {
        ...on,
        type,
        description,
        happened_at: isTimeChanged ? happened_at : new Date().toISOString(),
        follow_up_date,
      };
      const saved = await save.mutateAsync({ values });
      toast.success(`${saved.type} logged`);
      form.reset(empty());
    } catch (error) {
      showProblems(form, error);
    }
  });

  return (
    <section aria-label="Log activity" className="panel px-5 py-[18px]">
      <form noValidate onSubmit={submit} className="grid gap-3.5">
        <Fields form={form} title="Log activity">
          {/* Level with the two fields beside it */}
          <Button type="submit" disabled={save.isPending} className="mt-6 min-w-[104px]">
            Log {type.toLowerCase()}
          </Button>
        </Fields>
        <FormProblem message={form.formState.errors.root?.message} />
      </form>
    </section>
  );
}

/** Edits an activity in a dialog (T4). */
export function EditActivityDialog({ activity, onClose }: { activity: ActivityEntry; onClose: () => void }) {
  const save = useSave<ActivityEntry>("activities");
  const form = useActivityForm(() => ({
    type: activity.type,
    description: activity.description,
    happened_at: localDateTime(new Date(activity.at)),
    follow_up_date: activity.follow_up_date ?? "",
    done: activity.done,
  }));
  const followUpDate = useWatch({ control: form.control, name: "follow_up_date" });
  const isTimeChanged = Boolean(form.formState.dirtyFields.happened_at);

  const submit = form.handleSubmit(async (edited) => {
    try {
      // The field has no seconds, so a time that wasn't touched would look changed
      const saved = { ...activity, happened_at: isTimeChanged ? activity.at : edited.happened_at };
      const { type } = await save.mutateAsync({ id: activity.id, values: changedFields<Checked>(saved, edited) });
      toast.success(`${type} saved`);
      onClose();
    } catch (error) {
      showProblems(form, error);
    }
  });

  return (
    <FormDialog
      title={`Edit ${activity.type.toLowerCase()}`}
      action="Save"
      isSaving={save.isPending}
      problem={form.formState.errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Fields form={form} />
      {/* Only a follow-up can be done */}
      {followUpDate && (
        <label className="flex w-fit cursor-pointer items-center gap-2 font-medium">
          <input type="checkbox" className="size-4 accent-green-ink" {...form.register("done")} />
          Follow-up done
        </label>
      )}
    </FormDialog>
  );
}
