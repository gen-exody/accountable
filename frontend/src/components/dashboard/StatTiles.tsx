import type { ReactNode } from "react";
import type { Dashboard } from "@/api/types";
import { money, wholeDollars } from "@/lib/format";

/** The four figures (B3). */
export function StatTiles({ figures }: { figures: Dashboard["figures"] }) {
  return (
    <section aria-label="Sales figures" className="panel flex-none px-5 py-3.5 text-[13.5px]">
      <dl className="grid grid-cols-[1.25fr_0.9fr_1.25fr_1.25fr]">
        <Tile label="Revenue won this month" value={money(figures.revenue_this_month_cents)}>
          Last month <span className="num">{money(figures.revenue_last_month_cents)}</span>
        </Tile>
        <Tile label="Deals won this month" value={figures.deals_won_this_month}>
          Last month <span className="num">{figures.deals_won_last_month}</span>
        </Tile>
        <Tile label="Open pipeline" value={money(figures.open_pipeline_cents)}>
          <span className="num">{figures.open_deal_count}</span> {figures.open_deal_count === 1 ? "deal" : "deals"}
        </Tile>
        <Tile label="Expected revenue" value={wholeDollars(figures.expected_revenue_cents)}>
          Value times probability
        </Tile>
      </dl>
    </section>
  );
}

function Tile({ label, value, children }: { label: string; value: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 pr-5 last:pr-0">
      <dt>{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-2.5">
        <span className="num text-[28px] leading-[1.2] font-semibold tracking-[-0.05em]">{value}</span>
        <span className="text-ink-2">{children}</span>
      </dd>
    </div>
  );
}
