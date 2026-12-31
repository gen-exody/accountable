import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DealDetail } from "@/api/types";
import { AppShell } from "@/components/AppShell";
import { DealPage } from "@/pages/DealPage";
import { DealsPage } from "@/pages/DealsPage";
import { show } from "@/test-app";
import { aDeal, anActivity, aStageChange } from "@/test-data";

const cameras = (changes: Partial<DealDetail> = {}): DealDetail => ({
  ...aDeal({ stage: "Proposal", probability: 50 }),
  timeline: [],
  activity_count: 0,
  ...changes,
});

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

async function open(answers: Record<string, unknown>) {
  const shown = show(
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/deals/:id" element={<DealPage />} />
      </Route>
    </Routes>,
    "/deals/1",
    answers,
  );
  await screen.findByRole("heading", { level: 1, name: "Dock cameras" });
  return shown;
}

/** Each detail's label and value, as they're read. */
const details = () =>
  screen
    .getAllByRole("term")
    .map((label, index) => [label.textContent, screen.getAllByRole("definition")[index].textContent]);
const panel = (name: string) => within(screen.getByRole("region", { name }));
const press = (name: string) => user.click(screen.getByRole("button", { name }));

describe("what's on the page (D1)", () => {
  it("has an open deal's details, with its expected revenue in whole dollars", async () => {
    // Half of $12,501 is $6,250.50, and half a dollar is rounded up
    await open({ "GET /deals/1": cameras({ value_cents: 1_250_100 }) });
    expect(document.title).toBe("Dock cameras | Accountable");
    expect(details()).toEqual([
      ["Stage", "Proposal"],
      ["Probability", "50%"],
      ["Value", "$12,501"],
      ["Expected revenue", "$6,251"],
      ["Expected close date", "Jan 6, 2027"],
    ]);
    expect(screen.queryByText("Late")).toBeNull();
  });

  it("has no expected revenue for a closed deal, and its close date isn't an expected one", async () => {
    await open({ "GET /deals/1": cameras({ stage: "Won", probability: 100, close_date: "2026-12-21" }) });
    expect(details()).toEqual([
      ["Stage", "Won"],
      ["Probability", "100%"],
      ["Value", "$19,600"],
      ["Close date", "Dec 21, 2026"],
    ]);
  });

  it("marks a late deal (D8)", async () => {
    await open({ "GET /deals/1": cameras({ is_late: true, close_date: "2026-12-20" }) });
    expect(screen.getByText("Late")).toBeTruthy();
  });

  it("links to its organization and main contact, and has its timeline", async () => {
    await open({ "GET /deals/1": cameras({ timeline: [anActivity(), aStageChange()] }) });
    const address = (section: string, name: string) => panel(section).getByRole("link", { name }).getAttribute("href");
    expect(address("Organization", "Tidewater Marine")).toBe("/organizations/1");
    expect(address("Main contact", "Greta Olsen")).toBe("/contacts/1");
    const [call, move] = panel("Timeline").getAllByRole("listitem");
    expect(call.textContent).toContain("Call: Greta wants a second quote.");
    expect(move.textContent).toContain("Moved from New to Qualified");
    // Every entry is about this deal, so none needs its name
    expect(panel("Timeline").queryByRole("link")).toBeNull();
  });

  it("says so when it has no organization or main contact", async () => {
    await open({
      "GET /deals/1": cameras({
        organization_id: null,
        organization_name: null,
        main_contact_id: null,
        main_contact_name: null,
      }),
    });
    expect(panel("Organization").getByText("No organization.")).toBeTruthy();
    expect(panel("Main contact").getByText("No main contact.")).toBeTruthy();
  });
});

it("shows an edit everywhere on the page once it's saved, with a short message (A4)", async () => {
  const page = { status: 200, body: cameras() };
  const { sent } = await open({ "GET /deals/1": page, "PATCH /deals/1": aDeal({ name: "Dock lights" }) });
  await press("Edit");
  const dialog = within(await screen.findByRole("dialog", { name: "Edit deal" }));
  await user.clear(dialog.getByLabelText("Name"));
  await user.type(dialog.getByLabelText("Name"), "Dock lights");
  page.body = cameras({ name: "Dock lights" });
  await user.click(dialog.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Dock lights saved")).toBeTruthy();
  expect(await screen.findByRole("heading", { level: 1, name: "Dock lights" })).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(sent).toEqual([{ method: "PATCH", path: "/deals/1", body: { name: "Dock lights" } }]);
});

it("says what goes with it before deleting, then goes back to the list (X3)", async () => {
  const { sent, router } = await open({
    "GET /deals/1": cameras({ activity_count: 4, timeline: [anActivity(), aStageChange()] }),
    "GET /deals": [],
    "DELETE /deals/1": { status: 204, body: undefined },
  });
  await press("Delete");
  const dialog = within(await screen.findByRole("alertdialog", { name: "Delete Dock cameras?" }));
  expect(dialog.getByText("Its 4 activities and its history will be deleted too.")).toBeTruthy();

  await user.click(dialog.getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Dock cameras deleted")).toBeTruthy();
  expect(await screen.findByRole("heading", { level: 1, name: "Deals" })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/deals");
  expect(sent).toEqual([{ method: "DELETE", path: "/deals/1", body: undefined }]);
});

it("logs an activity on this deal (T1)", async () => {
  const { sent } = await open({ "GET /deals/1": cameras(), "POST /activities": anActivity() });
  await user.click(screen.getByLabelText("Call"));
  await user.type(screen.getByLabelText("Description"), "Greta wants a second quote.");
  await press("Log call");
  expect(await screen.findByText("Call logged")).toBeTruthy();
  expect(sent).toHaveLength(1);
  expect(sent[0].body).toMatchObject({ type: "Call", deal_id: 1 });
});
