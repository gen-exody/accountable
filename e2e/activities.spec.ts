import type { Locator, Page } from "@playwright/test";
import { cell, day, deleteDialog, dialog, expect, heading, message, pickOption, shown, test } from "./fixtures";

const timeline = (page: Page): Locator => page.getByRole("region", { name: "Timeline" }).getByRole("listitem");
const form = (page: Page): Locator => page.getByRole("region", { name: "Log activity" });

async function open(page: Page, section: "contacts" | "deals", name: string) {
  await page.goto(`/${section}`);
  await cell(page, name, 0).click();
  await expect(heading(page, name)).toBeVisible();
}

/** What a date and time field holds, some minutes from now. */
const moment = (minutes: number) => {
  const then = new Date(Date.now() + minutes * 60_000);
  return new Date(then.getTime() - then.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

test("log a call with a follow-up on a contact, edit it, mark it done and back, and delete it (T1, T4, T5, X4)", async ({
  page,
}) => {
  await open(page, "contacts", "Maya Chen");
  await form(page).getByText("Call", { exact: true }).click();
  await form(page).getByLabel("Description").fill("Maya wants the renewal by Friday.");
  await form(page).getByLabel("Follow-up date").fill(day(3));
  await form(page).getByRole("button", { name: "Log call" }).click();
  await expect(message(page, "Call logged")).toBeVisible();
  // The newest entry is first, the form is empty again
  const entry = timeline(page).first();
  await expect(entry).toContainText("Call: Maya wants the renewal by Friday.");
  await expect(entry).toContainText(`Follow up on ${shown(day(3))}`);
  await expect(form(page).getByLabel("Description")).toHaveValue("");
  await page.reload();
  await expect(entry).toContainText("Call: Maya wants the renewal by Friday.");

  await entry.getByRole("button", { name: "Edit" }).click();
  await dialog(page).getByText("Email", { exact: true }).click();
  await dialog(page).getByLabel("Description").fill("Sent Maya the renewal.");
  await dialog(page).getByLabel("Follow-up date").fill(day(-1));
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Email saved")).toBeVisible();
  await expect(entry).toContainText("Email: Sent Maya the renewal.");
  await expect(entry).toContainText("Overdue");

  await entry.getByRole("checkbox").click();
  await expect(message(page, "Follow-up marked done")).toBeVisible();
  await expect(entry).toContainText(`Done, was due ${shown(day(-1))}`);
  await page.reload();
  await expect(entry.getByRole("checkbox")).toBeChecked();
  await entry.getByRole("checkbox").click();
  await expect(entry).toContainText("Overdue");
  await expect(entry.getByRole("checkbox")).not.toBeChecked();

  const before = await timeline(page).count();
  await entry.getByRole("button", { name: "Delete" }).click();
  await expect(deleteDialog(page).getByRole("heading")).toHaveText("Delete this email?");
  await expect(deleteDialog(page)).toHaveAccessibleDescription("Its follow-up will be deleted too.");
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(timeline(page)).toHaveCount(before - 1);
  await page.reload();
  await expect(timeline(page)).toHaveCount(before - 1);
  await expect(page.getByText("Sent Maya the renewal.")).toHaveCount(0);
});

test("what's logged on a deal is in its main contact's timeline too, and can be changed there (T3, T4, T5)", async ({
  page,
}) => {
  await open(page, "deals", "Dock cameras");
  await form(page).getByLabel("Description").fill("The fuel berth needs a longer cable.");
  await form(page).getByLabel("When it happened").fill(moment(-90));
  await form(page).getByLabel("Follow-up date").fill(day());
  await form(page).getByRole("button", { name: "Log note" }).click();
  await expect(message(page, "Note logged")).toBeVisible();
  const entry = timeline(page).filter({ hasText: "The fuel berth needs a longer cable." });
  await expect(entry).toContainText("Today");
  // No need to name the deal on its own page
  await expect(entry.getByRole("link")).toHaveCount(0);

  await page.getByRole("region", { name: "Main contact" }).getByRole("link", { name: "Greta Olsen" }).click();
  await expect(heading(page, "Greta Olsen")).toBeVisible();
  await expect(entry.getByRole("link", { name: "Dock cameras" })).toBeVisible();
  await entry.getByRole("checkbox").click();
  await expect(entry).toContainText("Done, was due");
  await entry.getByRole("link", { name: "Dock cameras" }).click();
  await expect(heading(page, "Dock cameras")).toBeVisible();
  await expect(entry).toContainText("Done, was due");
});

test("an activity can't be in the future, and needs a description (T1)", async ({ page }) => {
  await open(page, "contacts", "Tom Reyes");
  const happened = form(page).getByLabel("When it happened");
  // It starts at now, to the minute
  expect([moment(0), moment(-1)]).toContain(await happened.inputValue());
  await happened.fill(moment(60));
  await form(page).getByRole("button", { name: "Log note" }).click();
  await expect(happened).toHaveAccessibleDescription("This can't be in the future. Use the follow-up date for plans.");
  await expect(form(page).getByLabel("Description")).toHaveAccessibleDescription("Enter a description.");
});

test("a stage change appears by itself (T2)", async ({ page }) => {
  await open(page, "deals", "Reception screens");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await pickOption(page, "Stage", "Won");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  const change = timeline(page).first();
  await expect(change).toContainText("Moved from Proposal to Won");
  await expect(change.getByRole("button")).toHaveCount(0);
  await page.getByRole("region", { name: "Main contact" }).getByRole("link", { name: "Nadia Rahman" }).click();
  await expect(heading(page, "Nadia Rahman")).toBeVisible();
  await expect(change).toContainText("Moved from Proposal to Won");
  await expect(change.getByRole("link", { name: "Reception screens" })).toBeVisible();
});
