import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { fields: { label: string; value: ReactNode }[]; twoColumns?: boolean };

/** A record's own fields. An empty one says so, which keeps every page the same. */
export function Details({ fields, twoColumns = false }: Props) {
  return (
    <section className="panel px-5 py-[18px]">
      <h2>Details</h2>
      <dl className={cn("mt-3 grid gap-x-4 gap-y-3", twoColumns && "grid-cols-2")}>
        {fields.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-[13px] text-ink-2">{label}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap wrap-anywhere">
              {value || <span className="text-ink-2">None</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
