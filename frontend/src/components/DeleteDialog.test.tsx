import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityEntry } from "@/api/types";
import { DeleteActivityDialog, DeleteRecordDialog } from "@/components/DeleteDialog";
import { show } from "@/test-app";
import { aContact, anActivity } from "@/test-data";

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";
const NOTHING_ELSE = "They have no activities or deals, so nothing else changes.";
const greta = { ...aContact(), deals: [], timeline: [], activity_count: 0 };

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

describe("deleting a record", () => {
  function open(answers: Record<string, unknown>) {
    const onClose = vi.fn();
    const onDeleted = vi.fn();
    const dialog = <DeleteRecordDialog kind="contacts" record={aContact()} onClose={onClose} onDeleted={onDeleted} />;
    return { ...show(dialog, "/contacts", answers), onClose, onDeleted };
  }

  it("can't be confirmed before it says what will happen", async () => {
    open({ "GET /contacts/1": greta });
    expect(button("Delete").disabled).toBe(true);
    expect(await screen.findByText(NOTHING_ELSE)).toBeTruthy();
    expect(button("Delete").disabled).toBe(false);
  });

  it("can't be confirmed when what will happen can't be loaded, until Try again loads it (A5)", async () => {
    const answer: { status: number; body: unknown } = { status: 502, body: null };
    const { sent } = open({ "GET /contacts/1": answer });
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE);
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();

    Object.assign(answer, { status: 200, body: greta });
    button("Try again").focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByText(NOTHING_ELSE)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    // Pressing the key once more mustn't delete anything
    expect(document.activeElement).not.toBe(button("Delete"));
    expect(button("Delete").disabled).toBe(false);
    expect(sent).toEqual([]);
  });

  it("changes nothing on Cancel", async () => {
    const { sent, onClose, onDeleted } = open({ "GET /contacts/1": greta });
    await screen.findByText(NOTHING_ELSE);
    await user.click(button("Cancel"));
    expect(onClose).toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });

  it("stays open and says what went wrong when it fails, so it can be tried again (A5)", async () => {
    const answer: { status: number; body: unknown } = { status: 502, body: null };
    const { onClose, onDeleted } = open({ "GET /contacts/1": greta, "DELETE /contacts/1": answer });
    await screen.findByText(NOTHING_ELSE);
    await user.click(button("Delete"));
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE);
    expect(onClose).not.toHaveBeenCalled();

    Object.assign(answer, { status: 204, body: undefined });
    await user.click(button("Delete"));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });
});

describe("deleting an activity (X4)", () => {
  function open(activity: ActivityEntry, answers: Record<string, unknown> = {}) {
    const onClose = vi.fn();
    return { ...show(<DeleteActivityDialog activity={activity} onClose={onClose} />, "/deals/1", answers), onClose };
  }

  it("says that its follow-up goes too, then deletes it", async () => {
    const { sent, onClose } = open(anActivity({ follow_up_date: "2027-01-04" }), {
      "DELETE /activities/1": { status: 204, body: undefined },
    });
    expect(screen.getByRole("alertdialog", { name: "Delete this call?" })).toBeTruthy();
    expect(screen.getByText("Its follow-up will be deleted too.")).toBeTruthy();
    await user.click(button("Delete"));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([{ method: "DELETE", path: "/activities/1", body: undefined }]);
  });

  it("says when nothing else changes, and what went wrong when it fails (A5)", async () => {
    const { onClose } = open(anActivity({ type: "Email" }), { "DELETE /activities/1": { status: 502, body: null } });
    expect(screen.getByRole("alertdialog", { name: "Delete this email?" })).toBeTruthy();
    expect(screen.getByText("It has no follow-up, so nothing else changes.")).toBeTruthy();
    await user.click(button("Delete"));
    expect((await screen.findByRole("alert")).textContent).toBe(UNREACHABLE);
    expect(onClose).not.toHaveBeenCalled();
  });
});
