import { ArrowRight, Mail, Pencil, Phone, StickyNote, Trash2, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import type { ActivityEntry, ActivityType, StageChangeEntry, TimelineEntry } from "@/api/types";
import { EditActivityDialog } from "@/components/ActivityForm";
import { DeleteActivityDialog } from "@/components/DeleteDialog";
import { DoneButton } from "@/components/DoneButton";
import { Button } from "@/components/ui/button";
import { useRecordDialogs } from "@/lib/dialogs";
import { date, dateTime, today } from "@/lib/format";
import { cn } from "@/lib/utils";

const ICONS: Record<ActivityType, LucideIcon> = { Note: StickyNote, Call: Phone, Email: Mail };

type Props = {
  entries: TimelineEntry[];
  /** On a contact's page, the entries of their deals are labelled with the deal's name (T3). */
  showDeal?: boolean;
};

/** Activities and stage changes, newest first (T2 to T5). */
export function Timeline({ entries, showDeal = false }: Props) {
  const { open, edit, remove, close } = useRecordDialogs<ActivityEntry>();
  return (
    <section aria-label="Timeline" className="panel px-5 py-[18px]">
      <h2>Timeline</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-ink-2">Nothing here yet. Log a note, a call or an email above.</p>
      ) : (
        <ol className="mt-1.5">
          {entries.map((entry) => (
            <li key={`${entry.kind}-${entry.id}`} className="flex gap-3.5 py-3">
              <EntryIcon entry={entry} />
              <div className="min-w-0 flex-1">
                {entry.kind === "activity" ? (
                  <Activity activity={entry} />
                ) : (
                  <p className="font-semibold">
                    Moved from {entry.from_stage} to {entry.to_stage}
                  </p>
                )}
                <Meta entry={entry} showDeal={showDeal} />
                {entry.kind === "activity" && entry.follow_up_date && (
                  <FollowUp activity={entry} date={entry.follow_up_date} />
                )}
              </div>
              {/* A stage change can't be edited or deleted */}
              {entry.kind === "activity" && (
                <div className="-my-1 flex-none">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-ink-2"
                    aria-label={`Edit ${entry.type.toLowerCase()}: ${entry.description}`}
                    title="Edit"
                    onClick={() => edit(entry)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-ink-2 hover:text-alert-ink"
                    aria-label={`Delete ${entry.type.toLowerCase()}: ${entry.description}`}
                    title="Delete"
                    onClick={() => remove(entry)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {open?.mode === "edit" && <EditActivityDialog activity={open.record} onClose={close} />}
      {open?.mode === "delete" && <DeleteActivityDialog activity={open.record} onClose={close} />}
    </section>
  );
}

function EntryIcon({ entry }: { entry: TimelineEntry }) {
  const Icon = entry.kind === "activity" ? ICONS[entry.type] : ArrowRight;
  return (
    <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full bg-page text-ink-2">
      <Icon className="size-4" />
    </span>
  );
}

const Activity = ({ activity: { type, description } }: { activity: ActivityEntry }) => (
  <p className="whitespace-pre-wrap wrap-anywhere">
    <b className="font-semibold">{type}:</b> {description}
  </p>
);

const Meta = ({ entry, showDeal }: { entry: ActivityEntry | StageChangeEntry; showDeal: boolean }) => (
  <p className="mt-0.5 text-[13px] text-ink-2">
    {showDeal && entry.deal && (
      <>
        <Link to={`/deals/${entry.deal.id}`} className="text-link wrap-anywhere">
          {entry.deal.name}
        </Link>
        {", "}
      </>
    )}
    <time dateTime={entry.at}>{dateTime(entry.at)}</time>
  </p>
);

function FollowUp({ activity, date: followUpDate }: { activity: ActivityEntry; date: string }) {
  const { done, is_overdue } = activity;
  return (
    <div className="mt-2 flex items-center gap-2.5">
      <DoneButton activity={activity} />
      <p className={cn(done && "text-green-ink")}>
        {done ? "Done, was due" : "Follow up on"} <span className="num text-[13px]">{date(followUpDate)}</span>
      </p>
      {is_overdue && (
        <span className="rounded-[6px] bg-alert px-[7px] py-1 text-xs leading-none font-semibold text-white">
          Overdue
        </span>
      )}
      {!done && followUpDate === today() && (
        <span className="rounded-[6px] bg-marigold px-[7px] py-1 text-xs leading-none font-semibold text-midnight">
          Today
        </span>
      )}
    </div>
  );
}
