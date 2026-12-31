import type { Deal, Stage, StageName } from "@/api/types";
import { applyStage, isOpen } from "@/lib/stages";

export type Totals = { count: number; value_cents: number; expected_cents: number };

/** Adds up exactly. A part of a cent is dropped only at the end, which never changes the figure in whole dollars. */
export function totalsOf(deals: Deal[]): Totals {
  let value = 0;
  let expected = 0;
  for (const deal of deals) {
    value += deal.value_cents;
    expected += deal.value_cents * deal.probability;
  }
  return { count: deals.length, value_cents: value, expected_cents: Math.floor(expected / 100) };
}

/** The figures at the top of the board: open deals only (P4). */
export const boardTotals = (deals: Deal[]): Totals => totalsOf(deals.filter((deal) => isOpen(deal.stage)));

/** A stage's cards, in the order they're in on the board. */
export const cardsIn = (deals: Deal[], stage: StageName): Deal[] =>
  deals.filter((deal) => deal.stage === stage).sort((a, b) => a.position - b.position);

export type Move = { id: number; stage: StageName; index: number };

/** The board with a card in its new place, and without a gap in the column it left. */
function place(deals: Deal[], from: StageName, moved: Deal, index: number): Deal[] {
  const others = deals.filter((card) => card.id !== moved.id);
  const target = cardsIn(others, moved.stage);
  target.splice(index, 0, moved);
  const left = from === moved.stage ? [] : cardsIn(others, from);

  const renumbered = new Map([...target, ...left].map((card) => [card.id, card]));
  for (const column of [target, left]) {
    column.forEach((card, position) => renumbered.set(card.id, { ...card, position }));
  }
  return deals.map((card) => renumbered.get(card.id) ?? card);
}

/** The board after a drop: the card in its new place, with everything a new stage changes (P5). */
export function moveDeal(deals: Deal[], { id, stage, index }: Move, stages: Stage[], today: string): Deal[] {
  const deal = deals.find((candidate) => candidate.id === id);
  return deal ? place(deals, deal.stage, applyStage(deal, stage, stages, today), index) : deals;
}

/** The board after a move the backend has saved, with the deal as the backend returned it. */
export function withSaved(deals: Deal[], saved: Deal): Deal[] {
  const deal = deals.find((candidate) => candidate.id === saved.id);
  return deal ? place(deals, deal.stage, saved, saved.position) : deals;
}

/** The card that a card sits above, as the API asks for it: null at the end of the column. */
export function idBelow(deals: Deal[], id: number): number | null {
  const deal = deals.find((candidate) => candidate.id === id);
  if (!deal) return null;
  const column = cardsIn(deals, deal.stage);
  return column[column.findIndex((card) => card.id === id) + 1]?.id ?? null;
}
