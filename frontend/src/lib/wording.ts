/** The dashboard's opening line and the delete messages, including zero, one and many. */
import type { ContactDetail, Dashboard, DealDetail, OrganizationDetail, TimelineEntry } from "@/api/types";

/** `1 deal`, `2 deals`. */
export const count = (number: number, one: string, many = `${one}s`): string =>
  `${number.toLocaleString("en-US")} ${number === 1 ? one : many}`;

const are = (number: number) => (number === 1 ? "is" : "are");

/** `a`, `a and b`, `a, b and c`. */
const list = (parts: string[]): string =>
  parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;

/** What needs doing today, in one sentence (B1). */
export function openingLine({ due_today, overdue, late }: Pick<Dashboard, "due_today" | "overdue" | "late">): string {
  const parts: string[] = [];
  if (due_today) parts.push(`${count(due_today, "follow-up")} ${are(due_today)} due today`);
  if (overdue) parts.push(`${due_today ? overdue : count(overdue, "follow-up")} ${are(overdue)} overdue`);
  if (late) parts.push(`${count(late, "deal")} ${are(late)} late`);
  return parts.length ? `${list(parts)}.` : "You're up to date.";
}

/** What deleting does to everything linked to the record, with real numbers (X1 to X4). */
export const deleteMessage = {
  organizations({ contacts, deals }: Pick<OrganizationDetail, "contacts" | "deals">): string {
    const linked = [contacts.length && count(contacts.length, "contact"), deals.length && count(deals.length, "deal")];
    const kept = linked.filter((part) => typeof part === "string");
    if (!kept.length) return "It has no contacts or deals, so nothing else changes.";
    const verb = contacts.length + deals.length === 1 ? "stays" : "stay";
    return `Its ${list(kept)} ${verb}, with no organization.`;
  },

  contacts({ activity_count, deals }: Pick<ContactDetail, "activity_count" | "deals">): string {
    const parts: string[] = [];
    if (activity_count) parts.push(`${count(activity_count, "activity", "activities")} will be deleted too.`);
    if (deals.length) {
      parts.push(`${count(deals.length, "deal")} ${deals.length === 1 ? "stays" : "stay"}, with no main contact.`);
    }
    return parts.join(" ") || "They have no activities or deals, so nothing else changes.";
  },

  deals({ activity_count, timeline }: Pick<DealDetail, "activity_count" | "timeline">): string {
    const parts: string[] = [];
    if (activity_count) parts.push(`its ${count(activity_count, "activity", "activities")}`);
    if (timeline.some((entry: TimelineEntry) => entry.kind === "stage_change")) parts.push("its history");
    if (!parts.length) return "It has no activities, so nothing else changes.";
    const sentence = `${list(parts)} will be deleted too.`;
    return sentence[0].toUpperCase() + sentence.slice(1);
  },

  activity: (hasFollowUp: boolean): string =>
    hasFollowUp ? "Its follow-up will be deleted too." : "It has no follow-up, so nothing else changes.",
};
