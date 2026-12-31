import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRecords, useSave } from "@/api/hooks";
import type { Contact, ContactStatus } from "@/api/types";
import { Field, FormDialog } from "@/components/FormDialog";
import { RecordPicker } from "@/components/RecordPicker";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { changedFields } from "@/lib/changes";
import { showProblems } from "@/lib/save-form";
import { contactSchema } from "@/lib/schemas";

const STATUSES: ContactStatus[] = ["Lead", "Qualified", "Customer"];

/** What the form starts with: the contact's own details, or an empty form. */
const startingValues = (contact?: Contact) => ({
  name: contact?.name ?? "",
  email: contact?.email ?? "",
  phone: contact?.phone ?? "",
  job_title: contact?.job_title ?? "",
  status: contact?.status ?? "Lead",
  organization_id: contact?.organization_id ?? null,
});

/** Adds a contact, or edits the one it's given. */
export function ContactForm({ contact, onClose }: { contact?: Contact; onClose: () => void }) {
  const organizations = useRecords("organizations");
  const save = useSave<Contact>("contacts");
  const form = useForm({ resolver: zodResolver(contactSchema), defaultValues: startingValues(contact) });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (edited) => {
    try {
      const values = contact ? changedFields<typeof edited>(contact, edited) : edited;
      const saved = await save.mutateAsync({ id: contact?.id, values });
      toast.success(`${saved.name} ${contact ? "saved" : "added"}`);
      onClose();
    } catch (error) {
      showProblems(form, error);
    }
  });

  return (
    <FormDialog
      title={contact ? "Edit contact" : "Add contact"}
      action={contact ? "Save" : "Add contact"}
      isSaving={save.isPending}
      problem={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" error={errors.name?.message}>
        {(control) => <Input {...control} autoComplete="off" {...form.register("name")} />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Email" note="Optional" error={errors.email?.message}>
          {(control) => <Input {...control} type="email" autoComplete="off" {...form.register("email")} />}
        </Field>
        <Field label="Phone" note="Optional" error={errors.phone?.message}>
          {(control) => <Input {...control} type="tel" autoComplete="off" {...form.register("phone")} />}
        </Field>
        <Field label="Job title" note="Optional" error={errors.job_title?.message}>
          {(control) => <Input {...control} autoComplete="off" {...form.register("job_title")} />}
        </Field>
        <Field label="Status" error={errors.status?.message}>
          {(control) => (
            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...control} ref={field.ref} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
      </div>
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
                valueName={contact?.organization_name}
                noneLabel="No organization"
                emptyLabel="No organizations yet"
                searchLabel="Search organizations"
                onChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
    </FormDialog>
  );
}
