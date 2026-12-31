import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { useDashboard } from "@/api/hooks";
import type { ActivityEntry, AttentionItem } from "@/api/types";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { Toaster } from "@/components/ui/sonner";
import { refusal, show } from "@/test-app";
import { aDashboard, aDeal, anActivity } from "@/test-data";

const followUp = (date: string, changes: Partial<ActivityEntry>): AttentionItem => ({
  kind: "follow_up",
  date,
  activity: anActivity({ follow_up_date: date, ...changes }),
});
const quote = followUp("2026-12-19", { id: 1, description: "Send the quote." });
const visit = followUp("2026-12-21", { id: 2, type: "Email", description: "Plan the visit." });
const lateDeal: AttentionItem = {
  kind: "late_deal",
  date: "2026-12-22",
  deal: aDeal({ id: 9, name: "Barn sensors", value_cents: 2_775_099, is_late: true }),
};

const group = (name: string) => within(screen.getByRole("region", { name }));
const rows = (name: string) =>
  group(name)
    .getAllByRole("listitem")
    .map((row) => row.textContent);

describe("the list (B2)", () => {
  it("groups follow-ups and late deals by when they're due, each linked to its record", () => {
    const today = followUp("2026-12-28", {
      id: 3,
      type: "Note",
      description: "Ask about the budget.",
      deal: null,
      contact: { id: 4, name: "Greta Olsen" },
    });
    const later = followUp("2027-01-04", { id: 5, type: "Email", description: "Share the plan." });
    show(<NeedsAttention attention={{ overdue: [quote, lateDeal], today: [today], coming_up: [later] }} />, "/");

    const headings = group("Needs attention").getAllByRole("heading", { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(["Overdue 2", "Today 1", "Coming up 1"]);
    expect(rows("Overdue")).toEqual([
      "Call: Send the quote.Dock camerasDec 19, 2026",
      "Barn sensors is late. Worth $27,750.99.Tidewater MarineDec 22, 2026",
    ]);
    expect(rows("Today")).toEqual(["Note: Ask about the budget.Greta OlsenDec 28, 2026"]);
    expect(rows("Coming up")).toEqual(["Email: Share the plan.Dock camerasJan 4, 2027"]);
    const links = group("Needs attention").getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/deals/1", "/deals/9", "/contacts/4", "/deals/1"]);
  });

  it("leaves out a group with nothing in it, and has nothing to tick on a late deal", () => {
    show(<NeedsAttention attention={{ overdue: [lateDeal], today: [], coming_up: [] }} />, "/");
    const headings = group("Needs attention").getAllByRole("heading", { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(["Overdue 1"]);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});

describe("marking a follow-up done (T5)", () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
  });

  /** The list as the dashboard has it: loaded again after every change. */
  function LoadedList() {
    const { data } = useDashboard();
    return data ? <NeedsAttention attention={data.attention} /> : null;
  }

  /** Shows the list, with a backend whose overdue items can change. */
  async function open(overdue: AttentionItem[], answers: Record<string, unknown> = {}) {
    const dashboard = aDashboard({ attention: { overdue, today: [], coming_up: [] } });
    const app = (
      <>
        <Routes>
          <Route index element={<LoadedList />} />
          <Route path="*" element={<h1>Another page</h1>} />
        </Routes>
        <Toaster />
      </>
    );
    const shown = show(app, "/", {
      "GET /dashboard": dashboard,
      "PATCH /activities/1": anActivity(),
      "PATCH /activities/2": anActivity(),
      ...answers,
    });
    await count(overdue.length);
    const backendNowHas = (items: AttentionItem[]) => {
      dashboard.attention.overdue = items;
    };
    return { ...shown, backendNowHas };
  }

  const count = (number: number) => screen.findByRole("heading", { name: `Overdue ${number}` });
  const box = (description: string) => screen.getByRole("checkbox", { name: `Done: ${description}` });
  const isTicked = (description: string) => box(description).getAttribute("aria-checked") === "true";

  it("keeps it in its place, ticked and not counted, so a slip can be undone (B2)", async () => {
    const { sent, backendNowHas } = await open([quote, visit, lateDeal]);
    const inOrder = rows("Overdue");

    backendNowHas([quote, lateDeal]);
    await user.click(box("Plan the visit."));
    await count(2);
    backendNowHas([lateDeal]);
    await user.click(box("Send the quote."));
    await count(1);
    expect(rows("Overdue")).toEqual(inOrder);
    expect([isTicked("Send the quote."), isTicked("Plan the visit.")]).toEqual([true, true]);

    backendNowHas([visit, lateDeal]);
    await user.click(box("Plan the visit."));
    await count(2);
    expect(rows("Overdue")).toEqual(inOrder);
    expect([isTicked("Send the quote."), isTicked("Plan the visit.")]).toEqual([true, false]);
    expect(sent.map(({ path, body }) => [path, body])).toEqual([
      ["/activities/2", { done: true }],
      ["/activities/1", { done: true }],
      ["/activities/2", { done: false }],
    ]);
  });

  it("no longer shows it after you leave the dashboard and come back (B2)", async () => {
    const { router, backendNowHas } = await open([quote, lateDeal]);
    backendNowHas([lateDeal]);
    await user.click(box("Send the quote."));
    await count(1);
    expect(rows("Overdue")).toHaveLength(2);

    await act(() => router.navigate("/contacts"));
    expect(screen.getByRole("heading", { name: "Another page" })).toBeTruthy();
    await act(() => router.navigate("/"));
    await count(1);
    expect(rows("Overdue")).toEqual(["Barn sensors is late. Worth $27,750.99.Tidewater MarineDec 22, 2026"]);
  });

  it("goes back to not done when it can't be saved, and says why (A5)", async () => {
    await open([quote, lateDeal], { "PATCH /activities/1": refusal("This activity has no follow-up date.", {}) });
    await user.click(box("Send the quote."));
    expect(await screen.findByText("This activity has no follow-up date.")).toBeTruthy();
    expect(isTicked("Send the quote.")).toBe(false);
    expect(await count(2)).toBeTruthy();
  });
});
