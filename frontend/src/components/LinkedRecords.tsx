import type { ReactNode } from "react";
import { Link } from "react-router";
import type { RecordKind } from "@/api/hooks";

export type LinkedRecord = {
  id: number;
  name: string;
  /** Below the name. */
  detail?: ReactNode;
  /** On the right. */
  figures?: ReactNode;
};

type Props = {
  title: string;
  kind: RecordKind;
  records: LinkedRecord[];
  /** What to say when there are none. */
  none: string;
  /** Shows how many there are, for a list. */
  counted?: boolean;
};

/** The contacts, deals or organization that belong with a record, each with a link to its page (O1, C2, D1). */
export function LinkedRecords({ title, kind, records, none, counted = false }: Props) {
  return (
    <section aria-label={title} className="panel px-5 py-[18px]">
      <h2>
        {title}
        {counted && <span className="num ml-2 font-medium text-ink-2">{records.length}</span>}
      </h2>
      {records.length === 0 ? (
        <p className="mt-2 text-ink-2">{none}</p>
      ) : (
        <ul className="-mx-2 mt-1.5 -mb-1.5">
          {records.map(({ id, name, detail, figures }) => (
            <li key={id} className="relative flex items-start justify-between gap-4 rounded-md px-2 py-2 hover:bg-page">
              <div className="min-w-0 wrap-anywhere">
                {/* The whole row can be clicked, and the link is its name */}
                <Link to={`/${kind}/${id}`} className="text-link after:absolute after:inset-0">
                  {name}
                </Link>
                {detail && <p className="mt-0.5 text-[13px] text-ink-2">{detail}</p>}
              </div>
              {figures && <div className="flex-none text-right">{figures}</div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
