import {
  Bar,
  BarChart,
  LabelList,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type XAxisTickContentProps,
} from "recharts";
import type { OpenStageFigure } from "@/api/types";
import { BAR_CURSOR, BRIEF, ChartPanel, FILL, tip } from "@/components/dashboard/ChartPanel";
import { money, shortMoney, wholeDollars } from "@/lib/format";
import { STAGE_COLOR, tint } from "@/lib/stages";
import { count } from "@/lib/wording";

const Tip = tip<OpenStageFigure>((row) => ({
  figure: money(row.value_cents),
  name: `${wholeDollars(row.expected_revenue_cents)} expected`,
  more: `${row.stage}, ${count(row.deal_count, "deal")}`,
}));

/** The whole bar is the total value, and the solid part is the expected revenue. */
function StageBar({ x, y, width, height, payload, isActive }: BarShapeProps) {
  const { stage, value_cents, expected_revenue_cents } = payload as OpenStageFigure;
  if (height <= 0) return <g />;
  const color = STAGE_COLOR[stage];
  const base = y + height;
  const expected = value_cents ? (height * expected_revenue_cents) / value_cents : 0;
  const corner = Math.min(5, height);
  const bar = `M${x},${base} V${y + corner} q0,-${corner} ${corner},-${corner} h${width - corner * 2} q${corner},0 ${corner},${corner} V${base} z`;
  const clip = `open-${stage}`;
  return (
    <g opacity={isActive ? 0.85 : 1}>
      <clipPath id={clip}>
        <path d={bar} />
      </clipPath>
      <path d={bar} style={{ fill: tint(color, "--total-rest") }} />
      <rect x={x} y={base - expected} width={width} height={expected} fill={color} clipPath={`url(#${clip})`} />
    </g>
  );
}

/** The value of the open deals at each stage, and how much of it is expected revenue (B7). */
export function OpenPipelineChart({ stages }: { stages: OpenStageFigure[] }) {
  /** The stage's name, with its expected revenue below. */
  const label = ({ x, y, index, width, visibleTicksCount }: XAxisTickContentProps) => (
    <g>
      <text
        className="name"
        style={Number(width) / visibleTicksCount < 78 ? { fontSize: 11 } : undefined}
        x={x}
        y={Number(y) + 9}
        textAnchor="middle"
      >
        {stages[index].stage}
      </text>
      <text x={x} y={Number(y) + 26} textAnchor="middle">
        {shortMoney(stages[index].expected_revenue_cents)}
      </text>
    </g>
  );

  return (
    <ChartPanel
      title="Open pipeline by stage"
      note="The solid part is expected revenue"
      nothingYet={
        stages.every((row) => row.deal_count === 0) && "The value of your open deals shows here, stage by stage."
      }
      table={{
        headings: ["Stage", "Total value", "Expected revenue"],
        rows: stages.map((row) => [row.stage, money(row.value_cents), wholeDollars(row.expected_revenue_cents)]),
      }}
    >
      <BarChart {...FILL} data={stages} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} barCategoryGap="19%">
        <XAxis dataKey="stage" interval={0} height={40} axisLine={false} tickLine={false} tick={label} />
        <YAxis hide domain={[0, "dataMax"]} />
        <Tooltip content={Tip} cursor={BAR_CURSOR} isAnimationActive={false} />
        <Bar {...BRIEF} dataKey="value_cents" shape={StageBar} activeBar>
          <LabelList
            dataKey="value_cents"
            position="top"
            className="strong"
            fill="var(--ink)"
            offset={7}
            formatter={(cents) => shortMoney(Number(cents))}
          />
        </Bar>
      </BarChart>
    </ChartPanel>
  );
}
