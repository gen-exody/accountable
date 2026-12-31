import { useNavigate, useParams } from "react-router";
import { useRecord } from "@/api/hooks";
import type { ContactDetail } from "@/api/types";
import { ActivityForm } from "@/components/ActivityForm";
import { ContactForm } from "@/components/ContactForm";
import { ContactStatusLabel } from "@/components/ContactStatusLabel";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { Details } from "@/components/Details";
import { linkedDeals } from "@/components/linked-deals";
import { LinkedRecords } from "@/components/LinkedRecords";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";
import { RecordHeader } from "@/components/RecordHeader";
import { Timeline } from "@/components/Timeline";
import { useRecordDialogs } from "@/lib/dialogs";

/** A contact's details, their organization, the deals where they're the main contact, and their timeline (C2). */
export function ContactPage() {
  const { id = "" } = useParams();
  const query = useRecord("contacts", id);
  const navigate = useNavigate();
  const { open, edit, remove, close } = useRecordDialogs<ContactDetail>();
  return (
    <Page title={query.data?.name ?? "Contact"}>
      <LoadState query={query} missing={{ kind: "contact", list: "/contacts", listName: "contacts" }}>
        {(contact) => {
          const { email, phone, job_title, organization_id, organization_name, deals, timeline } = contact;
          return (
            <>
              <RecordHeader name={contact.name} onEdit={() => edit(contact)} onDelete={() => remove(contact)}>
                <ContactStatusLabel status={contact.status} />
              </RecordHeader>
              <div className="grid grid-cols-[380px_minmax(0,1fr)] items-start gap-3.5">
                <div className="grid gap-3.5">
                  <Details
                    fields={[
                      { label: "Job title", value: job_title },
                      {
                        label: "Email",
                        value: email && (
                          <a href={`mailto:${email}`} className="text-link">
                            {email}
                          </a>
                        ),
                      },
                      {
                        label: "Phone",
                        value: phone && (
                          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="text-link num">
                            {phone}
                          </a>
                        ),
                      },
                    ]}
                  />
                  <LinkedRecords
                    title="Organization"
                    kind="organizations"
                    none="No organization."
                    records={organization_id === null ? [] : [{ id: organization_id, name: organization_name! }]}
                  />
                  <LinkedRecords
                    title="Deals"
                    kind="deals"
                    counted
                    none="Not the main contact on any deals yet."
                    records={linkedDeals(deals)}
                  />
                </div>
                <div className="grid gap-3.5">
                  {/* A new form for each contact, so nothing typed for one is logged on another */}
                  <ActivityForm key={contact.id} on={{ contact_id: contact.id }} />
                  <Timeline entries={timeline} showDeal />
                </div>
              </div>
            </>
          );
        }}
      </LoadState>
      {open?.mode === "edit" && <ContactForm contact={open.record} onClose={close} />}
      {open?.mode === "delete" && (
        <DeleteRecordDialog
          kind="contacts"
          record={open.record}
          onClose={close}
          onDeleted={() => navigate("/contacts", { replace: true })}
        />
      )}
    </Page>
  );
}
