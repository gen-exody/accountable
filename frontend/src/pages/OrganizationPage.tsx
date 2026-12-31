import { useNavigate, useParams } from "react-router";
import { useRecord } from "@/api/hooks";
import type { OrganizationDetail } from "@/api/types";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { Details } from "@/components/Details";
import { linkedDeals } from "@/components/linked-deals";
import { LinkedRecords } from "@/components/LinkedRecords";
import { LoadState } from "@/components/LoadState";
import { ContactStatusLabel } from "@/components/ContactStatusLabel";
import { OrganizationForm } from "@/components/OrganizationForm";
import { Page } from "@/components/Page";
import { RecordHeader } from "@/components/RecordHeader";
import { WebsiteLink } from "@/components/WebsiteLink";
import { useRecordDialogs } from "@/lib/dialogs";

/** An organization's details, its contacts and its deals (O1). */
export function OrganizationPage() {
  const { id = "" } = useParams();
  const query = useRecord("organizations", id);
  const navigate = useNavigate();
  const { open, edit, remove, close } = useRecordDialogs<OrganizationDetail>();
  return (
    <Page title={query.data?.name ?? "Organization"}>
      <LoadState query={query} missing={{ kind: "organization", list: "/organizations", listName: "organizations" }}>
        {(organization) => (
          <>
            <RecordHeader
              name={organization.name}
              onEdit={() => edit(organization)}
              onDelete={() => remove(organization)}
            />
            <div className="grid grid-cols-[320px_minmax(0,1fr)_minmax(0,1fr)] items-start gap-3.5">
              <Details
                fields={[
                  { label: "Website", value: organization.website && <WebsiteLink website={organization.website} /> },
                  { label: "Industry", value: organization.industry },
                  { label: "Notes", value: organization.notes },
                ]}
              />
              <LinkedRecords
                title="Contacts"
                kind="contacts"
                counted
                none="No contacts at this organization yet."
                records={organization.contacts.map(({ id, name, job_title, status }) => ({
                  id,
                  name,
                  detail: job_title,
                  figures: <ContactStatusLabel status={status} />,
                }))}
              />
              <LinkedRecords
                title="Deals"
                kind="deals"
                counted
                none="No deals with this organization yet."
                records={linkedDeals(organization.deals)}
              />
            </div>
          </>
        )}
      </LoadState>
      {open?.mode === "edit" && <OrganizationForm organization={open.record} onClose={close} />}
      {open?.mode === "delete" && (
        <DeleteRecordDialog
          kind="organizations"
          record={open.record}
          onClose={close}
          onDeleted={() => navigate("/organizations", { replace: true })}
        />
      )}
    </Page>
  );
}
