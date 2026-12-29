import type { ReactNode } from "react";

/** One of the two lists. It scrolls inside its panel, so the page doesn't have to. */
export function ListPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="panel row-span-2 flex min-h-0 min-w-0 flex-col pt-4">
      <h2 className="px-[18px] pb-2 text-[14.5px]">{title}</h2>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-[18px] pb-3.5 text-[13.5px]">{children}</div>
    </section>
  );
}

export const NothingYet = ({ children }: { children: ReactNode }) => <p className="text-ink-2">{children}</p>;
