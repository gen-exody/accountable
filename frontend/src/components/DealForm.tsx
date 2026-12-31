import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { messageOf } from "@/api/client";
import { useRecords, useSave, useStages } from "@/api/hooks";
import type { Deal, Stage, StageName } from "@/api/types";
import { Field, FormDialog } from "@/components/FormDialog";
import { LateBadge } from "@/components/LateBadge";
import { RecordPicker } from "@/components/RecordPicker";
import { StageLabel } from "@/components/StageLabel";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { changedFields } from "@/lib/changes";
import { today, typedDollars } from "@/lib/format";
import { showProblems } from "@/lib/save-form";
import { dealSchema } from "@/lib/schemas";
import { applyStage, isOpen } from "@/lib/stages";

type Typed = z.input<typeof dealSchema>;
type Checked = z.output<typeof dealSchema>;
type Props = { deal?: Deal; /** The stage a new deal starts at. */ stage?: StageName; onClose: () => void };

const savedValues = (deal: Deal): Typed => ({
  name: deal.name,
  value: typedDollars(deal.value_cents),
  stage: deal.stage,
  probability: String(deal.probability),
  close_date: deal.close_date,
  organization_id: deal.organization_id,
  main_contact_id: deal.main_contact_id,
});

const newValues = (stage: StageName, stages: Stage[]): Typed => ({
  name: "",
  value: "",
  stage,
  probability: String(stages.find(({ name }) => name === stage)?.probability ?? 0),
  close_date: isOpen(stage) ? "" : today(),
  organization_id: null,
  main_contact_id: null,
});

const titleFor = (deal?: Deal) => (deal ? "Edit deal" : "Add deal");

/**
 * Adds a deal, or edits the one it's given. Waits for the stages, which have the usual probabilities (D2). Says so when
 * they can't be loaded, and offers "Try again" (A5).
 */
export function DealForm(props: Props) {
  const { data: stages, error, isFetching, isFetchedAfterMount, refetch } = useStages();
  if (stages) return <DealFormDialog {...props} stages={stages} />;
  // Nothing yet the first time they're loading, which takes only a moment
  if (!isFetchedAfterMount) return null;
  return (
    <FormDialog
      title={titleFor(props.deal)}
      action="Try again"
      isSaving={isFetching}
      problem={messageOf(error)}
      onSubmit={(event) => {
        event.preventDefault();
        void refetch();
      }}
      onClose={props.onClose}
    />
  );
}

/** The form's fields, and what picking a stage does to them. */
function useDealForm(deal: Deal | undefined, firstStage: StageName, stages: Stage[]) {
  const form = useForm<Typed, unknown, Checked>({
    resolver: zodResolver(dealSchema),
    defaultValues: deal ? savedValues(deal) : newValues(firstStage, stages),
  });
  const { isSubmitted } = form.formState;
  // The date that comes back when an open stage is picked again (D5)
  const expectedDate = useRef(deal?.expected_close_date ?? "");

  /** The probability, the close date and its label change as soon as a stage is picked, and can be changed again. */
  function pickStage(picked: StageName) {
    const typed = form.getValues();
    if (isOpen(typed.stage)) expectedDate.current = typed.close_date;
    const before = {
      stage: typed.stage,
      probability: Number(typed.probability),
      close_date: typed.close_date,
      expected_close_date: expectedDate.current,
      is_late: false,
    };
    // Back at the saved stage nothing has changed, so what was saved comes back
    const after =
      picked === deal?.stage
        ? { probability: deal.probability, close_date: isOpen(picked) ? expectedDate.current : deal.close_date }
        : applyStage(before, picked, stages, today());
    form.setValue("stage", picked);
    form.setValue("probability", String(after.probability), { shouldValidate: isSubmitted });
    form.setValue("close_date", after.close_date, { shouldValidate: isSubmitted });
  }

  return { form, pickStage };
}

function DealFormDialog({ deal, stage: firstStage = "New", stages, onClose }: Props & { stages: Stage[] }) {
  const save = useSave<Deal>("deals");
  const { form, pickStage } = useDealForm(deal, firstStage, stages);
  const { errors } = form.formState;
  const [stage, closeDate] = useWatch({ control: form.control, name: ["stage", "close_date"] });

  const submit = form.handleSubmit(async (edited) => {
    try {
      let values: object = edited;
      if (deal) {
        const { stage, probability, close_date } = edited;
        // With a new stage, the backend would set these two itself unless they're sent
        values = {
          ...changedFields<typeof edited>(deal, edited),
          ...(stage !== deal.stage && { probability, close_date }),
        };
      }
      const saved = await save.mutateAsync({ id: deal?.id, values });
      toast.success(`${saved.name} ${deal ? "saved" : "added"}`);
      onClose();
    } catch (error) {
      showProblems(form, error, { value_cents: "value" });
    }
  });

  const isLate = isOpen(stage) && closeDate !== "" && closeDate < today();

  return (
    <FormDialog
      title={titleFor(deal)}
      action={deal ? "Save" : "Add deal"}
      isSaving={save.isPending}
      problem={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" error={errors.name?.message}>
        {(control) => <Input {...control} autoComplete="off" {...form.register("name")} />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Stage" error={errors.stage?.message}>
          {(control) => (
            <Controller
              control={form.control}
              name="stage"
              render={({ field }) => (
                <Select value={field.value} onValueChange={(picked) => pickStage(picked as StageName)}>
                  <SelectTrigger {...control} ref={field.ref} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map(({ name }) => (
                      <SelectItem key={name} value={name}>
                        <StageLabel stage={name} />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
        <Field label="Probability (%)" error={errors.probability?.message}>
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              autoComplete="off"
              className="num read-only:bg-page read-only:text-ink-2"
              // Won is always 100% and Lost always 0% (D3)
              readOnly={!isOpen(stage)}
              {...form.register("probability")}
            />
          )}
        </Field>
        <Field label="Value (US$)" error={errors.value?.message}>
          {(control) => (
            <Input {...control} inputMode="decimal" autoComplete="off" className="num" {...form.register("value")} />
          )}
        </Field>
        <Field
          label={isOpen(stage) ? "Expected close date" : "Close date"}
          note={isLate && <LateBadge />}
          error={errors.close_date?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="date"
              className="num"
              max={isOpen(stage) ? "9999-12-31" : today()}
              {...form.register("close_date")}
            />
          )}
        </Field>
      </div>
      <LinkFields form={form} deal={deal} />
    </FormDialog>
  );
}

/** Who the deal is with. */
function LinkFields({ form, deal }: { form: UseFormReturn<Typed, unknown, Checked>; deal?: Deal }) {
  const organizations = useRecords("organizations");
  const contacts = useRecords("contacts");
  const { errors } = form.formState;
  return (
    <>
      <Field label="Organization" note="Optional" error={errors.organization_id?.message}>
        {(control) => (
          <Controller
            control={form.control}
            name="organization_id"
            render={({ field }) => (
              <RecordPicker
                control={control}
                query={organizations}
                options={organizations.data}
                value={field.value}
                valueName={deal?.organization_name}
                noneLabel="No organization"
                emptyLabel="No organizations yet"
                searchLabel="Search organizations"
                onChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field label="Main contact" note="Optional" error={errors.main_contact_id?.message}>
        {(control) => (
          <Controller
            control={form.control}
            name="main_contact_id"
            render={({ field }) => (
              <RecordPicker
                control={control}
                query={contacts}
                options={contacts.data?.map(({ id, name, organization_name }) => ({
                  id,
                  name,
                  detail: organization_name,
                }))}
                value={field.value}
                valueName={deal?.main_contact_name}
                noneLabel="No main contact"
                emptyLabel="No contacts yet"
                searchLabel="Search contacts"
                onChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
    </>
  );
}
