import { describe, expect, it } from "vitest";
import { applyStage, byStageAndDate } from "@/lib/stages";
import { aDeal, STAGES } from "@/test-data";

const TODAY = "2026-12-28";
const change = (deal: ReturnType<typeof aDeal>, stage: Parameters<typeof applyStage>[1]) => {
  const { probability, close_date, is_late } = applyStage(deal, stage, STAGES, TODAY);
  return { probability, close_date, is_late };
};

describe("applyStage", () => {
  it.each([
    ["Qualified", 25],
    ["Proposal", 50],
    ["Negotiation", 75],
  ] as const)("gives %s its usual probability and keeps the date (D2)", (stage, probability) => {
    const deal = aDeal({ probability: 40 });
    expect(change(deal, stage)).toEqual({ probability, close_date: "2027-01-06", is_late: false });
  });

  it("keeps a probability set by hand when the stage stays the same (D3)", () => {
    const deal = aDeal({ probability: 40 });
    expect(applyStage(deal, "New", STAGES, TODAY)).toEqual(deal);
  });

  it("closes a late deal today, at 100% or 0%, and it's no longer late (D3, D4)", () => {
    const late = aDeal({ close_date: "2026-12-11", expected_close_date: "2026-12-11", is_late: true });
    expect(change(late, "Won")).toEqual({ probability: 100, close_date: TODAY, is_late: false });
    expect(change(late, "Lost")).toEqual({ probability: 0, close_date: TODAY, is_late: false });
  });

  it("sets today again when a deal goes from Won to Lost (D4)", () => {
    const won = aDeal({ stage: "Won", probability: 100, close_date: "2026-11-05" });
    expect(change(won, "Lost")).toEqual({ probability: 0, close_date: TODAY, is_late: false });
  });

  it("brings the expected date back when a deal reopens (D5)", () => {
    const won = aDeal({ stage: "Won", probability: 100, close_date: "2026-12-10" });
    expect(change(won, "Proposal")).toEqual({ probability: 50, close_date: "2027-01-06", is_late: false });
  });

  it("is late straight away when that date has passed, but not when it's today (D5, D8)", () => {
    const reopened = (expected: string) =>
      change(aDeal({ stage: "Lost", probability: 0, close_date: "2026-12-14", expected_close_date: expected }), "New");
    expect(reopened("2026-12-27")).toEqual({ probability: 10, close_date: "2026-12-27", is_late: true });
    expect(reopened(TODAY)).toEqual({ probability: 10, close_date: TODAY, is_late: false });
  });
});

describe("byStageAndDate", () => {
  it("puts the deals in pipeline order, and the soonest first within a stage (L1)", () => {
    const deals = [
      aDeal({ id: 1, stage: "Lost", close_date: "2026-01-01" }),
      aDeal({ id: 2, stage: "Won", close_date: "2026-01-01" }),
      aDeal({ id: 3, stage: "New", close_date: "2027-02-01" }),
      aDeal({ id: 5, stage: "New", close_date: "2027-01-06" }),
      aDeal({ id: 4, stage: "New", close_date: "2027-01-06" }),
      aDeal({ id: 6, stage: "Negotiation", close_date: "2027-03-01" }),
    ];
    expect(deals.sort(byStageAndDate).map(({ id }) => id)).toEqual([4, 5, 3, 6, 2, 1]);
  });
});
