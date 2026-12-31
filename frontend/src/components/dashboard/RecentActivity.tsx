import { Link } from "react-router";
import type { TimelineEntry } from "@/api/types";
import { ListPanel, NothingYet } from "@/components/dashboard/ListPanel";
import { when } from "@/lib/format";

/** The 10 newest activities and stage changes (B8). */
export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ListPanel title="Recent activity">
      {entries.length === 0 ? (
        <NothingYet>Notes, calls, emails and stage changes show here.</NothingYet>
      ) : (
        <ul className="text-[13px]">
          {entries.map((entry) => (
            <li key={`${entry.kind}-${entry.id}`} className="py-2 leading-[1.38]">
              {entry.kind === "activity" ? (
                <p className="line-clamp-4 wrap-anywhere">
                  <b>{entry.type}:</b> {entry.description}
                </p>
              ) : (
                <p className="font-bold">
                  Moved from {entry.from_stage} to {entry.to_stage}
                </p>
              )}
              <p className="text-[12px] wrap-anywhere text-ink-2">
                <Link
                  to={entry.deal ? `/deals/${entry.deal.id}` : `/contacts/${entry.contact?.id}`}
                  className="text-link"
                >
                  {(entry.deal ?? entry.contact)?.name}
                </Link>
                , <time dateTime={entry.at}>{when(entry.at)}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </ListPanel>
  );
}
