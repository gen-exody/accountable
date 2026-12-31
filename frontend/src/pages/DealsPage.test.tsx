import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Deal } from "@/api/types";
import { DealsPage } from "@/pages/DealsPage";
import { show } from "@/test-app";
import { aDeal } from "@/test-data";

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Opens the page. The backend's list of deals can be changed later, through `list.body`. */
async function open(deals: Deal[], answers: Record<string, unknown> = {}) {
  const list = { status: 200, body: deals };
  const shown = show(<DealsPage />, "/deals", { "GET /deals": list, ...answers });
  await screen.findByRole("heading", { level: 1, name: "Deals" });
  return { ...shown, list };
}

/** What each row says, without the headings and the buttons at the end. */
const rows = () =>
  screen
    .queryAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .slice(0, -1)
        .map((cell) => cell.textContent),
    );
const names = () => rows().map(([name]) => name);
const press = (name: string) => user.click(screen.getByRole("button", { name }));

it("shows each deal's fields, and marks a late one (D8)", async () => {
  await open([
    aDeal({ is_late: true, close_date: "2026-12-20" }),
    aDeal({
      id: 2,
      name: "Night lights",
      stage: "Won",
      probability: 100,
      value_cents: 250_050,
      organization_name: null,
      main_contact_name: null,
    }),
  ]);
  expect(rows()).toEqual([
    ["Dock cameras", "Tidewater Marine", "Greta Olsen", "New", "$19,600", "10%", "LateDec 20, 2026"],
    ["Night lights", "", "", "Won", "$2,500.50", "100%", "Jan 6, 2027"],
  ]);
  expect(screen.getByRole("link", { name: "Dock cameras" }).getAttribute("href")).toBe("/deals/1");
});

it("says what belongs here when there are no deals, and adds the first one (A4, A6)", async () => {
  const { list } = await open([], { "POST /deals": aDeal() });
  expect(screen.getByText("No deals yet. Add the first sale you're working on.")).toBeTruthy();
  await press("Add deal");
  const dialog = within(await screen.findByRole("dialog", { name: "Add deal" }));
  await user.type(dialog.getByLabelText("Name"), "Dock cameras");
  await user.type(dialog.getByLabelText("Value (US$)"), "19,600");
  await user.type(dialog.getByLabelText("Expected close date"), "2027-01-06");
  list.body = [aDeal()];
  await user.click(dialog.getByRole("button", { name: "Add deal" }));
  await waitFor(() => expect(names()).toEqual(["Dock cameras"]));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("edits the deal whose Edit was pressed (A3)", async () => {
  const { sent, list } = await open([aDeal(), aDeal({ id: 2, name: "Night lights" })], {
    "PATCH /deals/2": aDeal({ id: 2, name: "Deck lights" }),
  });
  await press("Edit Night lights");
  const dialog = within(await screen.findByRole("dialog", { name: "Edit deal" }));
  expect(dialog.getByLabelText<HTMLInputElement>("Name").value).toBe("Night lights");
  await user.clear(dialog.getByLabelText("Name"));
  await user.type(dialog.getByLabelText("Name"), "Deck lights");
  list.body = [aDeal(), aDeal({ id: 2, name: "Deck lights" })];
  await user.click(dialog.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(names()).toEqual(["Dock cameras", "Deck lights"]));
  expect(sent).toEqual([{ method: "PATCH", path: "/deals/2", body: { name: "Deck lights" } }]);
});

it("deletes the deal whose Delete was pressed, and stays in the table (X3)", async () => {
  const { sent, router, list } = await open([aDeal(), aDeal({ id: 2, name: "Night lights" })], {
    "GET /deals/2": { ...aDeal({ id: 2, name: "Night lights" }), timeline: [], activity_count: 0 },
    "DELETE /deals/2": { status: 204, body: undefined },
  });
  await press("Delete Night lights");
  const dialog = within(await screen.findByRole("alertdialog", { name: "Delete Night lights?" }));
  expect(await dialog.findByText("It has no activities, so nothing else changes.")).toBeTruthy();
  list.body = [aDeal()];
  await user.click(dialog.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(names()).toEqual(["Dock cameras"]));
  expect(router.state.location.pathname).toBe("/deals");
  expect(sent).toEqual([{ method: "DELETE", path: "/deals/2", body: undefined }]);
});

it("sorts dates and percentages by what they mean, not by how they're written (L1)", async () => {
  await open([
    aDeal({ id: 1, name: "In April", probability: 100, close_date: "2027-04-01" }),
    aDeal({ id: 2, name: "In December", probability: 25, close_date: "2026-12-31" }),
    aDeal({ id: 3, name: "In February", probability: 5, close_date: "2027-02-01" }),
  ]);
  await press("Close date");
  expect(names()).toEqual(["In December", "In February", "In April"]);
  await press("Probability");
  expect(names()).toEqual(["In February", "In December", "In April"]);
  await press("Name");
  expect(names()).toEqual(["In April", "In December", "In February"]);
});
