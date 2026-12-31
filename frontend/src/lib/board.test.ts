import { describe, expect, it } from "vitest";
import type { StageName } from "@/api/types";
import { boardTotals, cardsIn, idBelow, moveDeal, totalsOf, withSaved } from "@/lib/board";
import { aDeal, STAGES } from "@/test-data";

const TODAY = "2026-12-28";
const board = [
  aDeal({ id: 1, stage: "New", position: 0, value_cents: 1001, probability: 10 }),
  aDeal({ id: 2, stage: "New", position: 1, value_cents: 2003, probability: 25 }),
  aDeal({ id: 3, stage: "New", position: 2, value_cents: 3000, probability: 10 }),
  aDeal({ id: 4, stage: "Proposal", position: 0, value_cents: 10_033, probability: 50 }),
  aDeal({ id: 5, stage: "Won", position: 0, value_cents: 99_999, probability: 100, close_date: "2026-12-10" }),
  aDeal({ id: 6, stage: "Lost", position: 0, value_cents: 5000, probability: 0, close_date: "2026-12-10" }),
];
const move = (id: number, stage: StageName, index: number) => moveDeal(board, { id, stage, index }, STAGES, TODAY);
const ids = (deals: typeof board, stage: StageName) => cardsIn(deals, stage).map((deal) => deal.id);

describe("totals (P4)", () => {
  it("cover the open deals only at the top of the board", () => {
    expect(boardTotals(board)).toEqual({
      count: 4,
      value_cents: 1001 + 2003 + 3000 + 10_033,
      // 100.1 + 500.75 + 300 + 5016.5 = 5917.35 cents, added up before the part of a cent is dropped
      expected_cents: 5917,
    });
  });

  it("are each column's own", () => {
    expect(totalsOf(cardsIn(board, "New"))).toEqual({ count: 3, value_cents: 6004, expected_cents: 900 });
    expect(totalsOf(cardsIn(board, "Won"))).toEqual({ count: 1, value_cents: 99_999, expected_cents: 99_999 });
    expect(totalsOf(cardsIn(board, "Lost"))).toEqual({ count: 1, value_cents: 5000, expected_cents: 0 });
    expect(totalsOf([])).toEqual({ count: 0, value_cents: 0, expected_cents: 0 });
  });

  it("stay exact with the highest values", () => {
    const deals = Array.from({ length: 50 }, (_, id) =>
      aDeal({ id, value_cents: 100_000_000_000 - 1, probability: 99 }),
    );
    expect(totalsOf(deals).expected_cents).toBe(Number((99_999_999_999n * 99n * 50n) / 100n));
  });
});

describe("moveDeal (P5)", () => {
  it("moves a card within its column, and changes nothing else about it", () => {
    const moved = move(3, "New", 0);
    expect(ids(moved, "New")).toEqual([3, 1, 2]);
    expect(moved.find((deal) => deal.id === 3)).toEqual({ ...board[2], position: 0 });
    expect(ids(move(1, "New", 2), "New")).toEqual([2, 3, 1]);
    expect(ids(move(1, "New", 1), "New")).toEqual([2, 1, 3]);
  });

  it("moves a card to the top, middle and end of another column", () => {
    expect(ids(move(4, "New", 0), "New")).toEqual([4, 1, 2, 3]);
    expect(ids(move(4, "New", 1), "New")).toEqual([1, 4, 2, 3]);
    expect(ids(move(4, "New", 3), "New")).toEqual([1, 2, 3, 4]);
  });

  it("moves a card into an empty column and leaves an empty one behind", () => {
    const moved = move(4, "Negotiation", 0);
    expect(ids(moved, "Negotiation")).toEqual([4]);
    expect(ids(moved, "Proposal")).toEqual([]);
  });

  it("leaves places that count up from 0 in both columns", () => {
    const moved = move(1, "Proposal", 1);
    expect(cardsIn(moved, "New").map((deal) => deal.position)).toEqual([0, 1]);
    expect(cardsIn(moved, "Proposal").map((deal) => deal.position)).toEqual([0, 1]);
  });

  it("applies the new stage, and the totals follow", () => {
    const moved = move(4, "Won", 0);
    expect(moved.find((deal) => deal.id === 4)).toMatchObject({ probability: 100, close_date: TODAY, is_late: false });
    expect(boardTotals(moved).value_cents).toBe(6004);
    expect(totalsOf(cardsIn(moved, "Won")).value_cents).toBe(99_999 + 10_033);
  });

  it("knows which card is below, for the API", () => {
    const moved = move(4, "New", 1);
    expect(idBelow(moved, 4)).toBe(2);
    expect(idBelow(moved, 3)).toBeNull();
  });

  it("puts a saved deal where the backend has it, as the backend returned it", () => {
    const saved = { ...board[0], stage: "Proposal" as const, position: 1, probability: 45 };
    const after = withSaved(board, saved);
    expect(ids(after, "Proposal")).toEqual([4, 1]);
    expect(cardsIn(after, "New").map(({ id, position }) => [id, position])).toEqual([
      [2, 0],
      [3, 1],
    ]);
    expect(after.find(({ id }) => id === 1)).toEqual(saved);
  });

  it("changes nothing for a card that's no longer on the board", () => {
    expect(move(99, "Won", 0)).toEqual(board);
    expect(withSaved(board, aDeal({ id: 99, stage: "Won" }))).toEqual(board);
    expect(idBelow(board, 99)).toBeNull();
  });
});
