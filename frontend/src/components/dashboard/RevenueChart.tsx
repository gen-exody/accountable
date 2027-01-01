import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis, type DotItemDotProps } from "recharts";
import type { MonthFigure } from "@/api/types";
import { AXIS, BRIEF, ChartPanel, FILL, MONTH_AXIS, tip } from "@/components/dashboard/ChartPanel";
import { money, month, shortMoney } from "@/lib/format";

const Tip = tip<MonthFigure>((row) => ({ figure: money(row.revenue_cents), name: month(row.month, true) }));

/** Every other month, ending with this one. */
export const labelledMonths = (months: MonthFigure[]) =>
  months.filter((_, index) => (months.length - 1 - index) % 2 === 0).map((row) => row.month);

/** Revenue won in each of the last 12 months (B4). */
export function RevenueChart({ months }: { months: MonthFigure[] }) {
  /** This month's figure, on the last point only. */
  const lastPoint = ({ cx, cy, index, payload }: DotItemDotProps) =>
    index === months.length - 1 ? (
      <g key="last">
        <circle cx={cx} cy={cy} r={5} fill="var(--green-ink)" stroke="var(--panel)" strokeWidth={2} />
        <text className="strong" x={Number(cx) + 4} y={Number(cy) - 12} textAnchor="end">
          {shortMoney(payload.revenue_cents)}
        </text>
      </g>
    ) : (
      <g key={index} />
    );

  return (
    <ChartPanel
      title="Revenue won"
      nothingYet={
        months.every((row) => row.revenue_cents === 0) && "Revenue from the deals you win shows here, month by month."
      }
      table={{
        headings: ["Month", "Revenue won"],
        rows: months.map((row) => [month(row.month, true), money(row.revenue_cents)]),
      }}
    >
      <AreaChart {...FILL} data={months} margin={{ top: 26, right: 14, bottom: 0, left: 5 }}>
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis
          {...MONTH_AXIS}
          dataKey="month"
          ticks={labelledMonths(months)}
          interval={0}
          tickFormatter={(value) => month(value)}
        />
        <YAxis {...AXIS} tickFormatter={(cents) => shortMoney(cents)} tickCount={4} width="auto" tickMargin={2} />
        <Tooltip content={Tip} cursor={{ stroke: "var(--field)" }} isAnimationActive={false} />
        <Area
          {...BRIEF}
          type="linear"
          dataKey="revenue_cents"
          stroke="var(--green-ink)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="var(--revenue-fill)"
          fillOpacity={1}
          dot={lastPoint}
          activeDot={{ r: 5, fill: "var(--green-ink)", stroke: "var(--panel)", strokeWidth: 2 }}
        />
      </AreaChart>
    </ChartPanel>
  );
}
