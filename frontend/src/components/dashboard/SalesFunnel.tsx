import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Bar, BarChart, Tooltip, XAxis, YAxis, type BarShapeProps, type YAxisTickContentProps } from "recharts";
import type { StageFigure } from "@/api/types";
import { BAR_CURSOR, BRIEF, ChartPanel, FILL, tip } from "@/components/dashboard/ChartPanel";
import { money, shortMoney } from "@/lib/format";
import { STAGE_COLOR } from "@/lib/stages";

type Step = StageFigure & { next_cents: number };

const Tip = tip<Step>((step) => ({ figure: money(step.value_cents), name: `Reached ${step.stage}` }));

/** One step, centered between the names and the figures: as wide as the value that reached it at the top, and as the next step's at the bottom. */
function StepShape({ y, height, width, background, payload, isActive }: BarShapeProps) {
  const { stage, value_cents, next_cents } = payload as Step;
  // The background is the row between the two axes. The chart's own box would include their labels.
  const middle = (background?.x ?? 0) + (background?.width ?? 0) / 2;
  const top = width / 2;
  const bottom = value_cents ? (top * next_cents) / value_cents : 0;
  const corners = [
    [middle - top, y],
    [middle + top, y],
    [middle + bottom, y + height],
    [middle - bottom, y + height],
  ];
  return (
    <polygon
      points={corners.map((corner) => corner.join(",")).join(" ")}
      fill={STAGE_COLOR[stage]}
      opacity={isActive ? 0.85 : 1}
    />
  );
}

/** For each arrow key, the one that makes Recharts go that way. */
const RECHARTS_KEYS: Partial<Record<string, string>> = {
  ArrowDown: "ArrowLeft",
  ArrowRight: "ArrowLeft",
  ArrowUp: "ArrowRight",
  ArrowLeft: "ArrowRight",
};

class RechartsKey extends KeyboardEvent {}

/** In a chart that runs down the page, Recharts has left and right the wrong way round, and leaves out up and down. */
function correctArrowKey(event: ReactKeyboardEvent) {
  const key = RECHARTS_KEYS[event.key];
  // With one of these held, it's a shortcut of the browser
  const isShortcut = event.altKey || event.ctrlKey || event.metaKey;
  if (!key || isShortcut || event.nativeEvent instanceof RechartsKey) return;
  event.preventDefault();
  event.stopPropagation();
  event.target.dispatchEvent(new RechartsKey("keydown", { key, bubbles: true, cancelable: true }));
}

/** The value that reached each stage (B6). */
export function SalesFunnel({ funnel }: { funnel: StageFigure[] }) {
  const steps: Step[] = funnel.map((step, index) => ({ ...step, next_cents: (funnel[index + 1] ?? step).value_cents }));

  // The stage's name at the left edge of the panel, and its figure at the right edge
  const name = ({ y, payload }: YAxisTickContentProps) => (
    <text className="name" x={0} y={y} dy={4}>
      {payload.value}
    </text>
  );
  const figure = ({ x, y, index }: YAxisTickContentProps) => (
    <text className="strong" x={Number(x) + 54} y={y} dy={4} textAnchor="end">
      {shortMoney(steps[index].value_cents)}
    </text>
  );

  return (
    <ChartPanel
      title="Sales funnel"
      nothingYet={
        funnel.every((step) => step.value_cents === 0) && "How much of your sales gets as far as each stage shows here."
      }
      table={{
        headings: ["Stage", "Value that reached it"],
        rows: funnel.map((step) => [step.stage, money(step.value_cents)]),
      }}
    >
      <div role="presentation" className="size-full" onKeyDownCapture={correctArrowKey}>
        <BarChart
          {...FILL}
          layout="vertical"
          data={steps}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          barCategoryGap={1}
        >
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="stage"
            width={92}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={name}
          />
          <YAxis
            yAxisId="figures"
            orientation="right"
            type="category"
            dataKey="stage"
            width={62}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={figure}
          />
          <Tooltip content={Tip} cursor={BAR_CURSOR} isAnimationActive={false} />
          <Bar {...BRIEF} dataKey="value_cents" shape={StepShape} activeBar />
        </BarChart>
      </div>
    </ChartPanel>
  );
}
