import { CircleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { ActivityEntry, AttentionItem, Dashboard, Deal } from "@/api/types";
import { ListPanel, NothingYet } from "@/components/dashboard/ListPanel";
import { DoneButton } from "@/components/DoneButton";
import { date, money } from "@/lib/format";
import { cn } from "@/lib/utils";

const GROUPS = [
  { key: "overdue", title: "Overdue" },
  { key: "today", title: "Today" },
  { key: "coming_up", title: "Coming up" },
] as const;
type GroupKey = (typeof GROUPS)[number]["key"];

/** A follow-up that was marked done here, and its place in the list at the time. */
type Kept = { group: GroupKey; index: number; item: AttentionItem };

const idOf = (item: AttentionItem) =>
  item.kind === "follow_up" ? `activity-${item.activity.id}` : `deal-${item.deal.id}`;
const isDone = (item: AttentionItem) => item.kind === "follow_up" && item.activity.done;

/** Follow-ups and late deals, by when they're due (B2). */
export function NeedsAttention({ attention }: { attention: Dashboard["attention"] }) {
  // A follow-up that's marked done stays where it is until you leave the dashboard, so a slip can be undone (T5)
  const [kept, setKept] = useState<Kept[]>([]);

  const groups = GROUPS.map(({ key, title }) => {
    const items = [...attention[key]];
    const listed = new Set(Object.values(attention).flat().map(idOf));
    for (const { group, index, item } of kept) {
      if (group === key && !listed.has(idOf(item))) items.splice(index, 0, item);
    }
    return { key, title, items };
  }).filter(({ items }) => items.length > 0);

  function keep(group: GroupKey, index: number, activity: ActivityEntry, itemDate: string) {
    const item: AttentionItem = { kind: "follow_up", date: itemDate, activity: { ...activity, done: true } };
    setKept((current) =>
      [...current.filter((other) => idOf(other.item) !== idOf(item)), { group, index, item }].sort(
        (a, b) => a.index - b.index,
      ),
    );
  }

  return (
    <ListPanel title="Needs attention">
      {groups.length === 0 && (
        <NothingYet>
          Follow-ups and late deals show here. To add a follow-up, log an activity on a contact or a deal.
        </NothingYet>
      )}
      {groups.map(({ key, title, items }) => (
        <section key={key} aria-label={title}>
          <h3 className="sticky top-0 z-10 bg-panel pt-[7px] pb-[5px] text-[13px] leading-[1.45]">
            {title} <span className="num text-ink-2">{items.filter((item) => !isDone(item)).length}</span>
          </h3>
          <ul>
            {items.map((item, index) =>
              item.kind === "follow_up" ? (
                <FollowUpRow
                  key={idOf(item)}
                  activity={item.activity}
                  due={<DueDate date={item.date} isOverdue={key === "overdue" && !item.activity.done} />}
                  onChange={() => keep(key, index, item.activity, item.date)}
                />
              ) : (
                <LateDealRow key={idOf(item)} deal={item.deal} due={<DueDate date={item.date} isOverdue />} />
              ),
            )}
          </ul>
        </section>
      ))}
    </ListPanel>
  );
}

const ROW = "grid grid-cols-[20px_minmax(0,1fr)] gap-[11px] py-[7px] leading-[1.38]";
const META = "mt-0.5 flex justify-between gap-2 text-[12.5px]";

const DueDate = ({ date: due, isOverdue }: { date: string; isOverdue: boolean }) => (
  <span className={cn("num flex-none text-[12px]", isOverdue ? "font-semibold text-alert-ink" : "text-ink-2")}>
    {date(due)}
  </span>
);

function FollowUpRow({ activity, due, onChange }: { activity: ActivityEntry; due: ReactNode; onChange: () => void }) {
  const { type, description, contact, deal, done } = activity;
  return (
    <li className={ROW}>
      <DoneButton activity={activity} onChange={onChange} />
      <div className="min-w-0">
        <p className={cn("line-clamp-4 wrap-anywhere", done && "text-ink-2 line-through")}>
          <b>{type}:</b> {description}
        </p>
        <p className={META}>
          <Link
            to={deal ? `/deals/${deal.id}` : `/contacts/${contact?.id}`}
            className="text-link min-w-0 wrap-anywhere"
          >
            {(deal ?? contact)?.name}
          </Link>
          {due}
        </p>
      </div>
    </li>
  );
}

function LateDealRow({ deal, due }: { deal: Deal; due: ReactNode }) {
  return (
    <li className={ROW}>
      <CircleAlert aria-hidden className="size-5 text-alert-ink" />
      <div className="min-w-0">
        <p className="wrap-anywhere">
          <Link to={`/deals/${deal.id}`} className="font-bold underline-offset-3 hover:underline">
            {deal.name}
          </Link>{" "}
          is late. Worth <span className="num">{money(deal.value_cents)}</span>.
        </p>
        <p className={META}>
          <span className="min-w-0 wrap-anywhere text-ink-2">{deal.organization_name}</span>
          {due}
        </p>
      </div>
    </li>
  );
}
