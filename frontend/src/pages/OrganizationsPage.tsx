import { Link } from "react-router";
import { useRecords } from "@/api/hooks";
import type { Organization } from "@/api/types";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { LoadState } from "@/components/LoadState";
import { OrganizationForm } from "@/components/OrganizationForm";
import { Page } from "@/components/Page";
import { RecordTable, type RecordColumn } from "@/components/RecordTable";
import { WebsiteLink } from "@/components/WebsiteLink";
import { useRecordDialogs } from "@/lib/dialogs";

const COLUMNS: RecordColumn<Organization>[] = [
  {
    id: "name",
    header: "Name",
    value: ({ name }) => name,
    searched: true,
    cell: ({ id, name }) => (
      <Link to={`/organizations/${id}`} className="font-semibold hover:underline">
        {name}
      </Link>
    ),
  },
  { id: "industry", header: "Industry", value: ({ industry }) => industry, searched: true },
  {
    id: "website",
    header: "Website",
    value: ({ website }) => website?.replace(/^https?:\/\//i, "") ?? null,
    searched: true,
    cell: ({ website }) => website && <WebsiteLink website={website} />,
  },
  { id: "contacts", header: "Contacts", value: ({ contact_count }) => contact_count, align: "right", className: "num" },
  {
    id: "open_deals",
    header: "Open deals",
    value: ({ open_deal_count }) => open_deal_count,
    align: "right",
    className: "num",
  },
];

export function OrganizationsPage() {
  const query = useRecords("organizations");
  const { open, add, edit, remove, close } = useRecordDialogs<Organization>();
  return (
    <Page title="Organizations">
      <LoadState query={query}>
        {(organizations) => (
          <RecordTable
            title="Organizations"
            kind="organization"
            records={organizations}
            columns={COLUMNS}
            firstSort="name"
            emptyMessage="No organizations yet. Add the first company you do business with."
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
          />
        )}
      </LoadState>
      {open?.mode === "add" && <OrganizationForm onClose={close} />}
      {open?.mode === "edit" && <OrganizationForm organization={open.record} onClose={close} />}
      {open?.mode === "delete" && <DeleteRecordDialog kind="organizations" record={open.record} onClose={close} />}
    </Page>
  );
}
