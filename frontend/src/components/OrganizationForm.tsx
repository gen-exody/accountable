import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSave } from "@/api/hooks";
import type { Organization } from "@/api/types";
import { Field, FormDialog } from "@/components/FormDialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { changedFields } from "@/lib/changes";
import { showProblems } from "@/lib/save-form";
import { organizationSchema } from "@/lib/schemas";

/** What the form starts with: the organization's own details, or an empty form. */
const startingValues = (organization?: Organization) => ({
  name: organization?.name ?? "",
  website: organization?.website ?? "",
  industry: organization?.industry ?? "",
  notes: organization?.notes ?? "",
});

/** Adds an organization, or edits the one it's given. */
export function OrganizationForm({ organization, onClose }: { organization?: Organization; onClose: () => void }) {
  const save = useSave<Organization>("organizations");
  const form = useForm({ resolver: zodResolver(organizationSchema), defaultValues: startingValues(organization) });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (edited) => {
    try {
      const values = organization ? changedFields<typeof edited>(organization, edited) : edited;
      const saved = await save.mutateAsync({ id: organization?.id, values });
      toast.success(`${saved.name} ${organization ? "saved" : "added"}`);
      onClose();
    } catch (error) {
      showProblems(form, error);
    }
  });

  return (
    <FormDialog
      title={organization ? "Edit organization" : "Add organization"}
      action={organization ? "Save" : "Add organization"}
      isSaving={save.isPending}
      problem={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" error={errors.name?.message}>
        {(control) => <Input {...control} autoComplete="off" {...form.register("name")} />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Website" note="Optional" error={errors.website?.message}>
          {(control) => <Input {...control} inputMode="url" autoComplete="off" {...form.register("website")} />}
        </Field>
        <Field label="Industry" note="Optional" error={errors.industry?.message}>
          {(control) => <Input {...control} autoComplete="off" {...form.register("industry")} />}
        </Field>
      </div>
      <Field label="Notes" note="Optional" error={errors.notes?.message}>
        {(control) => <Textarea {...control} className="scroll-thin max-h-60 min-h-24" {...form.register("notes")} />}
      </Field>
    </FormDialog>
  );
}
