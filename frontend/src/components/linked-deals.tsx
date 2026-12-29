import type { Deal } from "@/api/types";
import { LateBadge } from "@/components/LateBadge";
import type { LinkedRecord } from "@/components/LinkedRecords";
import { StageLabel } from "@/components/StageLabel";
import { date, money } from "@/lib/format";
import { byStageAndDate } from "@/lib/stages";

/** Deals as they're listed on an organization's and a contact's page. */
export const linkedDeals = (deals: Deal[]): LinkedRecord[] =>
  deals.toSorted(byStageAndDate).map((deal) => ({
    id: deal.id,
    name: deal.name,
    detail: <StageLabel stage={deal.stage} />,
    figures: (
      <>
        <p className="num font-medium">{money(deal.value_cents)}</p>
        <p className="mt-0.5 flex items-center justify-end gap-1.5 text-[13px] text-ink-2">
          {deal.is_late && <LateBadge />}
          <span className="num">{date(deal.close_date)}</span>
        </p>
      </>
    ),
  }));
