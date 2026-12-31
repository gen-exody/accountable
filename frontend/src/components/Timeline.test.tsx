import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityEntry, StageChangeEntry } from "@/api/types";
import { Timeline } from "@/components/Timeline";
import { show } from "@/test-app";

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();
const DEAL = { id: 7, name: "Dock cameras" };

const activity = (changes: Partial<ActivityEntry> = {}): ActivityEntry => ({
  kind: "activity",
  id: 1,
  at: at(28, 9),
  contact: null,
  deal: DEAL,
  type: "Call",
  description: "Greta is booking the installers.",
  follow_up_date: null,
  done: false,
  is_overdue: false,
  ...changes,
});
const stageChange: StageChangeEntry = {
  kind: "stage_change",
  id: 1,
  at: at(27, 14),
  contact: null,
  deal: DEAL,
  from_stage: "Proposal",
  to_stage: "Negotiation",
};

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

const entries = () => screen.getAllByRole("listitem");

describe("the entries", () => {
  it("shows activities and stage changes in the order they come (T2, T3)", () => {
    show(<Timeline entries={[activity(), stageChange]} />, "/");
    expect(entries()).toHaveLength(2);
    expect(entries()[0].textContent).toBe("Call: Greta is booking the installers.Dec 28, 2026, 9:00 AM");
    expect(entries()[1].textContent).toBe("Moved from Proposal to NegotiationDec 27, 2026, 2:00 PM");
  });

  it("has Edit and Delete on an activity, and neither on a stage change (T2, T4)", () => {
    show(<Timeline entries={[activity(), stageChange]} />, "/");
    expect(
      within(entries()[0])
        .getAllByRole("button")
        .map((button) => button.title),
    ).toEqual(["Edit", "Delete"]);
    expect(within(entries()[1]).queryAllByRole("button")).toEqual([]);
  });

  it("labels the entries of a contact's deals with the deal's name, but not the contact's own (T3)", () => {
    show(<Timeline showDeal entries={[activity(), stageChange, activity({ id: 2, deal: null })]} />, "/");
    for (const entry of entries().slice(0, 2)) {
      expect(within(entry).getByRole("link", { name: "Dock cameras" }).getAttribute("href")).toBe("/deals/7");
    }
    expect(within(entries()[2]).queryByRole("link")).toBeNull();
  });

  it("says so when there are none", () => {
    show(<Timeline entries={[]} />, "/");
    expect(screen.getByText(/^Nothing here yet\./)).toBeTruthy();
  });
});

describe("a follow-up", () => {
  const followUps = [
    activity({ id: 1, follow_up_date: "2026-12-24", is_overdue: true }),
    activity({ id: 2, follow_up_date: "2026-12-28" }),
    activity({ id: 3, follow_up_date: "2027-01-04" }),
    activity({ id: 4, follow_up_date: "2026-12-20", done: true }),
  ];

  it("says when it's due, overdue or done", () => {
    show(<Timeline entries={followUps} />, "/");
    expect(entries().map((entry) => entry.textContent?.split("9:00 AM")[1])).toEqual([
      "Follow up on Dec 24, 2026Overdue",
      "Follow up on Dec 28, 2026Today",
      "Follow up on Jan 4, 2027",
      "Done, was due Dec 20, 2026",
    ]);
    expect(screen.getAllByRole("checkbox").map((box) => box.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
      "false",
      "true",
    ]);
  });

  it("is marked done and back (T5)", async () => {
    const { sent } = show(<Timeline entries={followUps} />, "/", {
      "PATCH /activities/1": followUps[0],
      "PATCH /activities/4": followUps[3],
    });
    await user.click(screen.getAllByRole("checkbox")[0]);
    await waitFor(() => expect(sent).toHaveLength(1));
    await user.click(screen.getAllByRole("checkbox")[3]);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent.map(({ path, body }) => [path, body])).toEqual([
      ["/activities/1", { done: true }],
      ["/activities/4", { done: false }],
    ]);
  });
});

describe("editing an activity (T4)", () => {
  it("sends only what changed, and never the time when it wasn't touched", async () => {
    const saved = activity({ at: new Date(2026, 11, 28, 9, 0, 42).toISOString(), follow_up_date: "2027-01-04" });
    const { sent } = show(<Timeline entries={[saved]} />, "/", { "PATCH /activities/1": saved });
    await user.click(screen.getByTitle("Edit"));
    const dialog = within(await screen.findByRole("dialog", { name: "Edit call" }));
    await user.click(dialog.getByLabelText("Follow-up done"));
    await user.type(dialog.getByLabelText("Description"), " Done.");
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ description: "Greta is booking the installers. Done.", done: true });
  });

  it("offers Done only when there's a follow-up date", async () => {
    show(<Timeline entries={[activity()]} />, "/");
    await user.click(screen.getByTitle("Edit"));
    await screen.findByRole("dialog");
    expect(screen.queryByLabelText("Follow-up done")).toBeNull();
    await user.type(screen.getByLabelText("Follow-up date"), "2027-01-04");
    expect(screen.getByLabelText("Follow-up done")).toBeTruthy();
  });
});
