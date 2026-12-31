import { useMemo } from "react";
import { Link } from "react-router";
import { useRecords } from "@/api/hooks";
import type { Deal } from "@/api/types";
import { DealForm } from "@/components/DealForm";
import { DeleteRecordDialog } from "@/components/DeleteDialog";
import { LateBadge } from "@/components/LateBadge";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";
import { RecordTable, type RecordColumn } from "@/components/RecordTable";
import { StageLabel } from "@/components/StageLabel";
import { useRecordDialogs } from "@/lib/dialogs";
import { date, money, percent } from "@/lib/format";
import { byStageAndDate, STAGE_ORDER } from "@/lib/stages";

const COLUMNS: RecordColumn<Deal>[] = [
  {
    id: "name",
    header: "Name",
    value: ({ name }) => name,
    searched: true,
    cell: ({ id, name }) => (
      <Link to={`/deals/${id}`} className="font-semibold hover:underline">
        {name}
      </Link>
    ),
  },
  { id: "organization", header: "Organization", value: ({ organization_name }) => organization_name, searched: true },
  { id: "main_contact", header: "Main contact", value: ({ main_contact_name }) => main_contact_name, searched: true },
  {
    id: "stage",
    header: "Stage",
    value: ({ stage }) => STAGE_ORDER.indexOf(stage),
    cell: ({ stage }) => <StageLabel stage={stage} />,
  },
  {
    id: "value",
    header: "Value",
    value: ({ value_cents }) => value_cents,
    cell: ({ value_cents }) => money(value_cents),
    align: "right",
    className: "num whitespace-nowrap",
  },
  {
    id: "probability",
    header: "Probability",
    value: ({ probability }) => probability,
    cell: ({ probability }) => percent(probability),
    align: "right",
    className: "num",
  },
  {
    id: "close_date",
    header: "Close date",
    value: ({ close_date }) => close_date,
    cell: (deal) => (
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        {deal.is_late && <LateBadge />}
        <span className="num">{date(deal.close_date)}</span>
      </span>
    ),
    align: "right",
  },
];

export function DealsPage() {
  const query = useRecords("deals");
  const { open, add, edit, remove, close } = useRecordDialogs<Deal>();
  const deals = useMemo(() => query.data?.toSorted(byStageAndDate) ?? [], [query.data]);
  return (
    <Page title="Deals">
      <LoadState query={query}>
        {() => (
          <RecordTable
            title="Deals"
            kind="deal"
            records={deals}
            columns={COLUMNS}
            firstSort="stage"
            emptyMessage="No deals yet. Add the first sale you're working on."
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
          />
        )}
      </LoadState>
      {open?.mode === "add" && <DealForm onClose={close} />}
      {open?.mode === "edit" && <DealForm deal={open.record} onClose={close} />}
      {open?.mode === "delete" && <DeleteRecordDialog kind="deals" record={open.record} onClose={close} />}
    </Page>
  );
}
