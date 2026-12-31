import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthFigure } from "@/api/types";
import { BAR_CURSOR, BRIEF, ChartPanel, FILL, MONTH_AXIS, tip } from "@/components/dashboard/ChartPanel";
import { labelledMonths } from "@/components/dashboard/RevenueChart";
import { month } from "@/lib/format";
import { count } from "@/lib/wording";

const Tip = tip<MonthFigure>((row) => ({
  figure: `${count(row.deals_won, "deal")} won`,
  name: month(row.month, true),
}));

/** The number of deals won in each of the last 12 months (B5). */
export function DealsWonChart({ months }: { months: MonthFigure[] }) {
  // A line at each whole number, or fewer when there are many deals
  const most = Math.max(...months.map((row) => row.deals_won));
  const step = Math.max(1, Math.ceil(most / 4));
  const lines = Array.from({ length: Math.floor(most / step) + 1 }, (_, index) => index * step);

  return (
    <ChartPanel
      title="Deals won"
      nothingYet={months.every((row) => row.deals_won === 0) && "The deals you win are counted here, month by month."}
      table={{
        headings: ["Month", "Deals won"],
        rows: months.map((row) => [month(row.month, true), String(row.deals_won)]),
      }}
    >
      <BarChart {...FILL} data={months} margin={{ top: 20, right: 0, bottom: 0, left: 0 }} barCategoryGap="19%">
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis
          {...MONTH_AXIS}
          dataKey="month"
          ticks={labelledMonths(months)}
          interval={0}
          tickFormatter={(value) => month(value)}
        />
        {/* Every bar has its number, so the scale needs none */}
        <YAxis hide domain={[0, most]} ticks={lines} />
        <Tooltip content={Tip} cursor={BAR_CURSOR} isAnimationActive={false} />
        <Bar {...BRIEF} dataKey="deals_won" fill="var(--green)" radius={[4, 4, 0, 0]} maxBarSize={34}>
          <LabelList dataKey="deals_won" position="top" className="strong" fill="var(--ink)" offset={6} />
        </Bar>
      </BarChart>
    </ChartPanel>
  );
}
