import { Link } from "react-router";
import { useRecords } from "@/api/hooks";
import type { Contact, ContactStatus } from "@/api/types";
import { ContactForm } from "@/components/ContactForm";
import { ContactStatusLabel } from "@/components/ContactStatusLabel";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";
import { RecordTable, type RecordColumn, type TableFilter } from "@/components/RecordTable";
import { StatusFilter } from "@/components/StatusFilter";
import { useRecordDialogs } from "@/lib/dialogs";

const STATUSES: ContactStatus[] = ["Lead", "Qualified", "Customer"];

const COLUMNS: RecordColumn<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: ({ name }) => name,
    searched: true,
    cell: ({ id, name }) => (
      <Link to={`/contacts/${id}`} className="font-semibold hover:underline">
        {name}
      </Link>
    ),
  },
  { id: "job_title", header: "Job title", value: ({ job_title }) => job_title, searched: true },
  { id: "organization", header: "Organization", value: ({ organization_name }) => organization_name, searched: true },
  { id: "email", header: "Email", value: ({ email }) => email, searched: true },
  {
    id: "phone",
    header: "Phone",
    value: ({ phone }) => phone,
    searched: true,
    className: "num text-[13px] whitespace-nowrap",
  },
  {
    id: "status",
    header: "Status",
    // From lead to customer, the order they go through
    value: ({ status }) => STATUSES.indexOf(status),
    cell: ({ status }) => <ContactStatusLabel status={status} />,
  },
];

/** An address with a status that doesn't exist shows them all. */
const statusFrom = (picked: string | null) => STATUSES.find((status) => status === picked) ?? null;

const STATUS_FILTER: TableFilter<Contact> = {
  name: "status",
  Control: ({ found, picked, onPick }) => (
    <StatusFilter contacts={found} status={statusFrom(picked)} onChange={onPick} />
  ),
  includes: ({ status }, picked) => status === (statusFrom(picked) ?? status),
};

export function ContactsPage() {
  const query = useRecords("contacts");
  const { open, add, edit, remove, close } = useRecordDialogs<Contact>();

  return (
    <Page title="Contacts">
      <LoadState query={query}>
        {(contacts) => (
          <RecordTable
            title="Contacts"
            kind="contact"
            records={contacts}
            columns={COLUMNS}
            firstSort="name"
            emptyMessage="No contacts yet. Add the first person you deal with."
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
            filter={STATUS_FILTER}
          />
        )}
      </LoadState>
      {open?.mode === "add" && <ContactForm onClose={close} />}
      {open?.mode === "edit" && <ContactForm contact={open.record} onClose={close} />}
      {open?.mode === "delete" && <DeleteRecordDialog kind="contacts" record={open.record} onClose={close} />}
    </Page>
  );
}
