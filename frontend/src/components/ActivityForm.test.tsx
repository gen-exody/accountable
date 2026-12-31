import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityEntry } from "@/api/types";
import { ActivityForm, EditActivityDialog } from "@/components/ActivityForm";
import { refusal, show } from "@/test-app";
import { anActivity } from "@/test-data";

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";
const IN_FUTURE = "This can't be in the future. Use the follow-up date for plans.";
const utc = (...local: [number, number, number, number, number]) => new Date(...local).toISOString();

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const problemWith = (label: string) =>
  document.getElementById(field(label).getAttribute("aria-describedby") ?? "")?.textContent;
const press = (name: string) => user.click(screen.getByRole("button", { name }));
async function retype(label: string, text: string) {
  await user.clear(field(label));
  if (text) await user.type(field(label), text);
}

describe("logging an activity (T1)", () => {
  const log = (answers: Record<string, unknown> = {}) =>
    show(<ActivityForm on={{ deal_id: 7 }} />, "/deals/7", answers);

  it("starts as a note that happens now, with no follow-up", () => {
    log();
    expect(field("Note").checked).toBe(true);
    expect(field("When it happened").value).toBe("2026-12-28T10:00");
    expect(field("Follow-up date").value).toBe("");
    expect(screen.getByRole("button", { name: "Log note" })).toBeTruthy();
  });

  it("sends every field, then is empty for the next one", async () => {
    const { sent } = log({ "POST /activities": anActivity({ type: "Email" }) });
    await user.click(field("Email"));
    await user.type(field("Description"), "Sent the second quote.");
    await retype("When it happened", "2026-12-24T16:30");
    await user.type(field("Follow-up date"), "2027-01-04");
    await press("Log email");
    await waitFor(() => expect(field("Description").value).toBe(""));
    expect(sent).toEqual([
      {
        method: "POST",
        path: "/activities",
        body: {
          deal_id: 7,
          type: "Email",
          description: "Sent the second quote.",
          happened_at: utc(2026, 11, 24, 16, 30),
          follow_up_date: "2027-01-04",
        },
      },
    ]);
    expect(field("Note").checked).toBe(true);
    expect(field("When it happened").value).toBe("2026-12-28T10:00");
    expect(field("Follow-up date").value).toBe("");
  });

  it("logs it at the moment it's sent, however long ago the page was opened", async () => {
    const { sent } = log({ "POST /activities": anActivity() });
    vi.setSystemTime(new Date(2026, 11, 28, 14, 20));
    await user.type(field("Description"), "Greta wants a second quote.");
    await press("Log note");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ happened_at: utc(2026, 11, 28, 14, 20), follow_up_date: null });
  });

  it("needs a description, and a time that isn't in the future", async () => {
    const { sent } = log();
    await retype("When it happened", "2026-12-28T10:01");
    await press("Log note");
    await waitFor(() => expect(problemWith("Description")).toBe("Enter a description."));
    expect(problemWith("When it happened")).toBe(IN_FUTURE);
    expect(sent).toEqual([]);
  });

  it("shows what the backend refused beside its field, and keeps what was typed (A3)", async () => {
    log({ "POST /activities": refusal(IN_FUTURE, { happened_at: IN_FUTURE }) });
    await user.type(field("Description"), "Greta wants a second quote.");
    await press("Log note");
    await waitFor(() => expect(problemWith("When it happened")).toBe(IN_FUTURE));
    expect(field("Description").value).toBe("Greta wants a second quote.");
  });

  it("says when the backend can't be reached, and keeps what was typed (A5)", async () => {
    log({ "POST /activities": { status: 502, body: null } });
    await user.type(field("Description"), "Greta wants a second quote.");
    await press("Log note");
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE);
    expect(field("Description").value).toBe("Greta wants a second quote.");
  });
});

describe("editing an activity (T4)", () => {
  const saved = anActivity({ at: utc(2026, 11, 21, 9, 15), follow_up_date: "2027-01-04", done: true });
  function edit(activity: ActivityEntry, answers: Record<string, unknown> = {}) {
    const onClose = vi.fn();
    return { ...show(<EditActivityDialog activity={activity} onClose={onClose} />, "/deals/1", answers), onClose };
  }

  it("starts from what was saved, and sends another type and time", async () => {
    const { sent, onClose } = edit(saved, { "PATCH /activities/1": saved });
    expect(field("Call").checked).toBe(true);
    expect(field("When it happened").value).toBe("2026-12-21T09:15");
    expect(field("Follow-up date").value).toBe("2027-01-04");
    expect(field("Follow-up done").checked).toBe(true);
    await user.click(field("Email"));
    await retype("When it happened", "2026-12-20T08:05");
    await press("Save");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      { method: "PATCH", path: "/activities/1", body: { type: "Email", happened_at: utc(2026, 11, 20, 8, 5) } },
    ]);
  });

  it("removes the follow-up, and the mark with it (T5)", async () => {
    const { sent } = edit(saved, { "PATCH /activities/1": saved });
    await user.clear(field("Follow-up date"));
    expect(screen.queryByLabelText("Follow-up done")).toBeNull();
    await press("Save");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ follow_up_date: null });
  });

  it("stays open with what was typed when the backend can't be reached (A5)", async () => {
    const { onClose } = edit(saved, { "PATCH /activities/1": { status: 502, body: null } });
    await retype("Description", "Greta wants a third quote.");
    await press("Save");
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE);
    expect(field("Description").value).toBe("Greta wants a third quote.");
    expect(onClose).not.toHaveBeenCalled();
  });
});
