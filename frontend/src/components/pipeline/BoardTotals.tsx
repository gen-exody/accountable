import type { Deal } from "@/api/types";
import { boardTotals } from "@/lib/board";
import { money, wholeDollars } from "@/lib/format";

/** The panel across the top of the pipeline, with the total and expected revenue of the open deals (P4). */
export function BoardTotals({ deals }: { deals: Deal[] }) {
  const totals = boardTotals(deals);
  return (
    <header className="panel flex flex-none items-baseline gap-10 px-5 py-3.5 text-[13.5px]">
      <h1 className="mr-auto text-[22px] tracking-[-0.01em]">Pipeline</h1>
      <p>
        Open pipeline
        <span className="num ml-2 text-[22px] font-semibold" data-testid="open-pipeline">
          {money(totals.value_cents)}
        </span>
      </p>
      <p>
        Expected revenue
        <span className="num ml-2 text-[22px] font-semibold" data-testid="expected-revenue">
          {wholeDollars(totals.expected_cents)}
        </span>
      </p>
    </header>
  );
}
