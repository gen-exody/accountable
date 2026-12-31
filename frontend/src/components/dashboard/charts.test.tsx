import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MonthFigure, OpenStageFigure, StageFigure } from "@/api/types";
import { DealsWonChart } from "@/components/dashboard/DealsWonChart";
import { OpenPipelineChart } from "@/components/dashboard/OpenPipelineChart";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { SalesFunnel } from "@/components/dashboard/SalesFunnel";
import { show } from "@/test-app";

const MONTHS: MonthFigure[] = [
  { month: "2026-09", revenue_cents: 0, deals_won: 0 },
  { month: "2026-10", revenue_cents: 4_250_050, deals_won: 1 },
  { month: "2026-11", revenue_cents: 6_850_000, deals_won: 9 },
  { month: "2026-12", revenue_cents: 10_980_000, deals_won: 3 },
];
const FUNNEL: StageFigure[] = [
  { stage: "New", value_cents: 137_910_000 },
  { stage: "Qualified", value_cents: 120_000_050 },
  { stage: "Proposal", value_cents: 90_000_000 },
  { stage: "Negotiation", value_cents: 6_400_000 },
  { stage: "Won", value_cents: 0 },
];
const OPEN_STAGES: OpenStageFigure[] = [
  { stage: "New", value_cents: 1_960_000, deal_count: 2, expected_revenue_cents: 196_000 },
  { stage: "Qualified", value_cents: 640_001, deal_count: 1, expected_revenue_cents: 160_050 },
  { stage: "Proposal", value_cents: 0, deal_count: 0, expected_revenue_cents: 0 },
  { stage: "Negotiation", value_cents: 22_120_000, deal_count: 4, expected_revenue_cents: 16_756_000 },
];

const panel = (title: string) => within(screen.getByRole("region", { name: title }));

/** The table behind a chart, row by row, with its headings first. */
const table = (title: string) =>
  within(screen.getByRole("table", { name: title }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("the table behind a chart", () => {
  it("has the revenue won in each month (B4)", () => {
    show(<RevenueChart months={MONTHS} />, "/");
    expect(table("Revenue won")).toEqual([
      ["Month", "Revenue won"],
      ["Sep 2026", "$0"],
      ["Oct 2026", "$42,500.50"],
      ["Nov 2026", "$68,500"],
      ["Dec 2026", "$109,800"],
    ]);
  });

  it("has the number of deals won in each month (B5)", () => {
    show(<DealsWonChart months={MONTHS} />, "/");
    expect(table("Deals won")).toEqual([
      ["Month", "Deals won"],
      ["Sep 2026", "0"],
      ["Oct 2026", "1"],
      ["Nov 2026", "9"],
      ["Dec 2026", "3"],
    ]);
  });

  it("has the value that reached each stage (B6)", () => {
    show(<SalesFunnel funnel={FUNNEL} />, "/");
    expect(table("Sales funnel")).toEqual([
      ["Stage", "Value that reached it"],
      ["New", "$1,379,100"],
      ["Qualified", "$1,200,000.50"],
      ["Proposal", "$900,000"],
      ["Negotiation", "$64,000"],
      ["Won", "$0"],
    ]);
  });

  it("has each open stage's total value and expected revenue (B7)", () => {
    show(<OpenPipelineChart stages={OPEN_STAGES} />, "/");
    expect(table("Open pipeline by stage")).toEqual([
      ["Stage", "Total value", "Expected revenue"],
      ["New", "$19,600", "$1,960"],
      ["Qualified", "$6,400.01", "$1,601"],
      ["Proposal", "$0", "$0"],
      ["Negotiation", "$221,200", "$167,560"],
    ]);
  });
});

describe("a chart on the screen", () => {
  // happy-dom has no layout, so every element is 0 by 0, and a chart that size isn't drawn
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(420);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(240);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const drawing = (title: string) => within(panel(title).getByRole("application"));

  it("names every other month, ending with this one, and has only this month's revenue on the line (B4)", async () => {
    show(<RevenueChart months={MONTHS} />, "/");
    expect(await drawing("Revenue won").findByText("$110K")).toBeTruthy();
    expect(
      drawing("Revenue won")
        .getAllByText(/^[A-Z][a-z]{2}$/)
        .map((name) => name.textContent),
    ).toEqual(["Oct", "Dec"]);
    expect(drawing("Revenue won").queryByText("$69K")).toBeNull();
  });

  it("has the number of deals won on each bar (B5)", async () => {
    show(<DealsWonChart months={MONTHS} />, "/");
    for (const number of ["1", "9", "3"]) {
      expect(await drawing("Deals won").findByText(number)).toBeTruthy();
    }
  });

  it("has every stage of the funnel, with its value in short (B6)", () => {
    show(<SalesFunnel funnel={FUNNEL} />, "/");
    for (const label of [
      "New",
      "$1.38M",
      "Qualified",
      "$1.2M",
      "Proposal",
      "$900K",
      "Negotiation",
      "$64K",
      "Won",
      "$0",
    ]) {
      expect(drawing("Sales funnel").getByText(label)).toBeTruthy();
    }
  });

  it("has every open stage with its total value and expected revenue, also one without deals (B7)", async () => {
    show(<OpenPipelineChart stages={OPEN_STAGES} />, "/");
    const pipeline = drawing("Open pipeline by stage");
    for (const label of ["New", "$20K", "$2K", "Qualified", "$6.4K", "$1.6K", "Negotiation", "$221K", "$168K"]) {
      expect(await pipeline.findByText(label)).toBeTruthy();
    }
    expect(pipeline.getByText("Proposal")).toBeTruthy();
    expect(pipeline.getAllByText("$0")).toHaveLength(2);
  });

  const exactFigure = (title: string, figure: string) => panel(title).findByText(figure, { selector: "p" });

  it.each<[string, ReactElement, string[]]>([
    ["Revenue won", <RevenueChart months={MONTHS.slice(1)} />, ["$42,500.50", "Oct 2026"]],
    ["Deals won", <DealsWonChart months={MONTHS} />, ["0 deals won", "Sep 2026"]],
    ["Sales funnel", <SalesFunnel funnel={FUNNEL} />, ["$1,379,100", "Reached New"]],
    [
      "Open pipeline by stage",
      <OpenPipelineChart stages={OPEN_STAGES} />,
      ["$19,600", "$1,960 expected", "New, 2 deals"],
    ],
  ])("%s shows exact figures while it has the keyboard (A8)", async (title, chart, figures) => {
    const user = userEvent.setup();
    show(chart, "/");
    await user.tab();
    for (const figure of figures) {
      expect(await exactFigure(title, figure)).toBeTruthy();
    }
    await user.tab();
    await waitFor(() => expect(panel(title).queryByText(figures[0], { selector: "p" })).toBeNull());
  });

  it("goes from bar to bar with the arrow keys (A8)", async () => {
    const user = userEvent.setup();
    show(<DealsWonChart months={MONTHS} />, "/");
    await user.tab();
    expect(await exactFigure("Deals won", "0 deals won")).toBeTruthy();
    await user.keyboard("{ArrowRight}");
    expect(await exactFigure("Deals won", "1 deal won")).toBeTruthy();
    expect(await exactFigure("Deals won", "Oct 2026")).toBeTruthy();
  });

  it("goes down the funnel with the down and right arrow keys, and back up with the other two (A8)", async () => {
    const user = userEvent.setup();
    show(<SalesFunnel funnel={FUNNEL} />, "/");
    await user.tab();
    expect(await exactFigure("Sales funnel", "Reached New")).toBeTruthy();
    for (const [key, stage] of [
      ["ArrowDown", "Qualified"],
      ["ArrowRight", "Proposal"],
      ["ArrowUp", "Qualified"],
      ["ArrowLeft", "New"],
      // There's nothing above the first
      ["ArrowUp", "New"],
    ]) {
      await user.keyboard(`{${key}}`);
      expect(await exactFigure("Sales funnel", `Reached ${stage}`)).toBeTruthy();
    }
  });

  it("is still drawn when no open deal has a value (B7)", () => {
    const withoutValue = OPEN_STAGES.map((row) => ({ ...row, value_cents: 0, expected_revenue_cents: 0 }));
    show(<OpenPipelineChart stages={withoutValue} />, "/");
    expect(drawing("Open pipeline by stage").getByText("Negotiation")).toBeTruthy();
  });
});
