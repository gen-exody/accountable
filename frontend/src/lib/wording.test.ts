import { describe, expect, it } from "vitest";
import type { Contact, Deal, TimelineEntry } from "@/api/types";
import { deleteMessage, openingLine } from "@/lib/wording";

describe("the opening line (B1)", () => {
  it.each([
    [0, 0, 0, "You're up to date."],
    [1, 0, 0, "1 follow-up is due today."],
    [2, 0, 0, "2 follow-ups are due today."],
    [0, 1, 0, "1 follow-up is overdue."],
    [0, 3, 0, "3 follow-ups are overdue."],
    [0, 0, 1, "1 deal is late."],
    [0, 0, 2, "2 deals are late."],
    [2, 3, 0, "2 follow-ups are due today and 3 are overdue."],
    [1, 1, 0, "1 follow-up is due today and 1 is overdue."],
    [2, 0, 1, "2 follow-ups are due today and 1 deal is late."],
    [0, 3, 2, "3 follow-ups are overdue and 2 deals are late."],
    [2, 3, 2, "2 follow-ups are due today, 3 are overdue and 2 deals are late."],
  ])("%i due today, %i overdue and %i late", (due_today, overdue, late, line) => {
    expect(openingLine({ due_today, overdue, late })).toBe(line);
  });
});

/** That many records, which are only counted. */
const some = <T,>(number: number) => Array.from({ length: number }, () => ({}) as T);

describe("the delete messages", () => {
  it.each([
    [0, 0, "It has no contacts or deals, so nothing else changes."],
    [1, 0, "Its 1 contact stays, with no organization."],
    [0, 1, "Its 1 deal stays, with no organization."],
    [1, 1, "Its 1 contact and 1 deal stay, with no organization."],
    [3, 2, "Its 3 contacts and 2 deals stay, with no organization."],
  ])("an organization with %i contacts and %i deals (X1)", (contacts, deals, message) => {
    expect(deleteMessage.organizations({ contacts: some<Contact>(contacts), deals: some<Deal>(deals) })).toBe(message);
  });

  it.each([
    [0, 0, "They have no activities or deals, so nothing else changes."],
    [1, 0, "1 activity will be deleted too."],
    [0, 1, "1 deal stays, with no main contact."],
    [5, 2, "5 activities will be deleted too. 2 deals stay, with no main contact."],
  ])("a contact with %i activities and %i deals (X2)", (activity_count, deals, message) => {
    expect(deleteMessage.contacts({ activity_count, deals: some<Deal>(deals) })).toBe(message);
  });

  const change = { kind: "stage_change" } as TimelineEntry;
  it.each([
    [0, [], "It has no activities, so nothing else changes."],
    [1, [], "Its 1 activity will be deleted too."],
    [0, [change], "Its history will be deleted too."],
    [4, [change], "Its 4 activities and its history will be deleted too."],
  ])("a deal with %i activities and the stage changes %j (X3)", (activity_count, timeline, message) => {
    expect(deleteMessage.deals({ activity_count, timeline })).toBe(message);
  });

  it("an activity, with and without a follow-up (X4)", () => {
    expect(deleteMessage.activity(true)).toBe("Its follow-up will be deleted too.");
    expect(deleteMessage.activity(false)).toBe("It has no follow-up, so nothing else changes.");
  });
});
