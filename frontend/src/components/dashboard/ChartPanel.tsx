import type { ReactNode } from "react";
import type { TooltipContentProps } from "recharts";

type Props = {
  title: string;
  note?: string;
  /** The same figures as a table, hidden from view, for screen readers and for the tests. */
  table: { headings: string[]; rows: string[][] };
  /** What to say in place of a chart with nothing in it. */
  nothingYet: string | false;
  children: ReactNode;
};

/** The panel around a chart. The chart fills what's left of it. */
export function ChartPanel({ title, note, table, nothingYet, children }: Props) {
  return (
    <section aria-label={title} className="panel relative flex min-h-0 min-w-0 flex-col px-[18px] py-4">
      <h2 className="text-[14.5px]">{title}</h2>
      {nothingYet ? (
        <p className="mt-2 text-[13.5px] text-ink-2">{nothingYet}</p>
      ) : (
        <>
          {note && <p className="text-[13px] text-ink-2">{note}</p>}
          <div className="chart relative mt-2 min-h-0 flex-1">
            <div className="absolute inset-0">{children}</div>
          </div>
        </>
      )}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              {table.headings.map((heading) => (
                <th key={heading} scope="col">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([name, ...figures]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {figures.map((figure, index) => (
                  <td key={index}>{figure}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Every chart fills its panel, and moves only briefly. */
export const FILL = { responsive: true, style: { width: "100%", height: "100%" } } as const;
export const BRIEF = { animationDuration: 240 } as const;

/** Recharts puts its own grey on an axis's labels, which a stylesheet can't change. */
export const AXIS = { axisLine: false, tickLine: false, tick: { fill: "var(--ink-2)" } } as const;
/** The months below a chart. */
export const MONTH_AXIS = { ...AXIS, height: 26, tickMargin: 6 } as const;

/** The exact figures under the pointer, or for the bar picked with the arrow keys. */
export function tip<T>(describe: (row: T) => { figure: string; name: string; more?: string }) {
  return function Tip({ active, payload }: TooltipContentProps) {
    const row = payload?.[0]?.payload as T | undefined;
    if (!active || !row) return null;
    const { figure, name, more } = describe(row);
    return (
      <div className="rounded-md bg-inverse px-2.5 py-1.5 text-xs leading-snug whitespace-nowrap text-on-inverse">
        <p className="num text-[13px] font-semibold">{figure}</p>
        <p className="text-on-inverse-2">{name}</p>
        {more && <p className="text-on-inverse-2">{more}</p>}
      </div>
    );
  };
}

export const BAR_CURSOR = { fill: "var(--hover-band)", stroke: "none" };
