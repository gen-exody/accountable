import { useNavigate, useParams } from "react-router";
import { useRecord } from "@/api/hooks";
import type { DealDetail } from "@/api/types";
import { ActivityForm } from "@/components/ActivityForm";
import { DealForm } from "@/components/DealForm";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { Details } from "@/components/Details";
import { LateBadge } from "@/components/LateBadge";
import { LinkedRecords } from "@/components/LinkedRecords";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";
import { RecordHeader } from "@/components/RecordHeader";
import { StageLabel } from "@/components/StageLabel";
import { Timeline } from "@/components/Timeline";
import { useRecordDialogs } from "@/lib/dialogs";
import { date, money, percent, wholeDollars } from "@/lib/format";
import { isOpen } from "@/lib/stages";

/** A deal's details, with links to its organization and main contact, and its timeline (D1). */
export function DealPage() {
  const { id = "" } = useParams();
  const query = useRecord("deals", id);
  const navigate = useNavigate();
  const { open, edit, remove, close } = useRecordDialogs<DealDetail>();
  return (
    <Page title={query.data?.name ?? "Deal"}>
      <LoadState query={query} missing={{ kind: "deal", list: "/deals", listName: "deals" }}>
        {(deal) => {
          const {
            stage,
            value_cents,
            probability,
            organization_id,
            organization_name,
            main_contact_id,
            main_contact_name,
          } = deal;
          return (
            <>
              <RecordHeader name={deal.name} onEdit={() => edit(deal)} onDelete={() => remove(deal)}>
                {deal.is_late && <LateBadge />}
              </RecordHeader>
              <div className="grid grid-cols-[380px_minmax(0,1fr)] items-start gap-3.5">
                <div className="grid gap-3.5">
                  <Details
                    twoColumns
                    fields={[
                      { label: "Stage", value: <StageLabel stage={stage} /> },
                      { label: "Probability", value: <span className="num">{percent(probability)}</span> },
                      { label: "Value", value: <span className="num">{money(value_cents)}</span> },
                      ...(isOpen(stage)
                        ? [
                            {
                              label: "Expected revenue",
                              value: (
                                <span className="num">
                                  {wholeDollars(Math.floor((value_cents * probability) / 100))}
                                </span>
                              ),
                            },
                          ]
                        : []),
                      {
                        label: isOpen(stage) ? "Expected close date" : "Close date",
                        value: <span className="num">{date(deal.close_date)}</span>,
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
                    title="Main contact"
                    kind="contacts"
                    none="No main contact."
                    records={main_contact_id === null ? [] : [{ id: main_contact_id, name: main_contact_name! }]}
                  />
                </div>
                <div className="grid gap-3.5">
                  <ActivityForm key={deal.id} on={{ deal_id: deal.id }} />
                  <Timeline entries={deal.timeline} />
                </div>
              </div>
            </>
          );
        }}
      </LoadState>
      {open?.mode === "edit" && <DealForm deal={open.record} onClose={close} />}
      {open?.mode === "delete" && (
        <DeleteRecordDialog
          kind="deals"
          record={open.record}
          onClose={close}
          onDeleted={() => navigate("/deals", { replace: true })}
        />
      )}
    </Page>
  );
}
