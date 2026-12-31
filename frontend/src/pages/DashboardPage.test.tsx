import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Dashboard } from "@/api/types";
import { DashboardPage } from "@/pages/DashboardPage";
import { show } from "@/test-app";
import { aDashboard } from "@/test-data";

const openingLine = () => screen.findByRole("heading", { level: 1 });

async function open(dashboard: Dashboard) {
  show(<DashboardPage />, "/", { "GET /dashboard": dashboard });
  await openingLine();
}

/** Each of the four figures, with what's beside it. */
const figures = () => {
  const tiles = within(screen.getByRole("region", { name: "Sales figures" }));
  const values = tiles.getAllByRole("definition").map((value) => value.textContent);
  return tiles.getAllByRole("term").map((label, index) => [label.textContent, values[index]]);
};

const FIGURES: Dashboard["figures"] = {
  revenue_this_month_cents: 10_980_000,
  revenue_last_month_cents: 6_850_050,
  deals_won_this_month: 3,
  deals_won_last_month: 2,
  open_pipeline_cents: 63_750_035,
  open_deal_count: 18,
  expected_revenue_cents: 30_648_050,
};

describe("the dashboard", () => {
  it("starts with what needs doing today, and has nothing to add (B1)", async () => {
    await open(aDashboard({ due_today: 2, overdue: 3, late: 2 }));
    expect((await openingLine()).textContent).toBe("2 follow-ups are due today, 3 are overdue and 2 deals are late.");
    expect(screen.queryByRole("button", { name: /^Add/ })).toBeNull();
  });

  it("has the four figures, with last month's beside this month's (B3)", async () => {
    await open(aDashboard({ figures: FIGURES }));
    expect(figures()).toEqual([
      ["Revenue won this month", "$109,800Last month $68,500.50"],
      ["Deals won this month", "3Last month 2"],
      ["Open pipeline", "$637,500.3518 deals"],
      ["Expected revenue", "$306,481Value times probability"],
    ]);
  });

  it("counts a single open deal as one deal (B3)", async () => {
    await open(aDashboard({ figures: { ...FIGURES, open_pipeline_cents: 1_960_000, open_deal_count: 1 } }));
    expect(figures()[2]).toEqual(["Open pipeline", "$19,6001 deal"]);
  });

  it("says what went wrong when it can't be loaded, and tries again (A5)", async () => {
    const answer: { status: number; body: unknown } = { status: 500, body: { message: "The database is locked." } };
    show(<DashboardPage />, "/", { "GET /dashboard": answer });
    expect((await screen.findByRole("alert")).textContent).toContain("The database is locked.");
    expect(screen.queryByRole("region")).toBeNull();

    Object.assign(answer, { status: 200, body: aDashboard() });
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect((await openingLine()).textContent).toBe("You're up to date.");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("the dashboard of an empty CRM (A6)", () => {
  const empty = aDashboard({
    is_empty: true,
    months: [{ month: "2026-12", revenue_cents: 0, deals_won: 0 }],
    funnel: [{ stage: "New", value_cents: 0 }],
    open_by_stage: [{ stage: "New", value_cents: 0, deal_count: 0, expected_revenue_cents: 0 }],
  });

  it("says how to start, and each panel says what belongs there", async () => {
    await open(empty);
    expect((await openingLine()).textContent).toBe("Add your first deal to see how sales are going.");
    for (const [panel, message] of [
      ["Needs attention", /^Follow-ups and late deals show here\./],
      ["Revenue won", "Revenue from the deals you win shows here, month by month."],
      ["Sales funnel", "How much of your sales gets as far as each stage shows here."],
      ["Recent activity", "Notes, calls, emails and stage changes show here."],
      ["Deals won", "The deals you win are counted here, month by month."],
      ["Open pipeline by stage", "The value of your open deals shows here, stage by stage."],
    ] as const) {
      expect(within(screen.getByRole("region", { name: panel })).getByText(message)).toBeTruthy();
    }
  });

  it.each(["Add deal", "Add contact"])("has the button %s, which opens its form", async (name) => {
    const user = userEvent.setup();
    await open(empty);
    await user.click(screen.getByRole("button", { name }));
    const dialog = await screen.findByRole("dialog", { name });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
