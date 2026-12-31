import type { Deal, Stage, StageName } from "@/api/types";

/** Each stage's color, the same everywhere. */
export const STAGE_COLOR: Record<StageName, string> = {
  New: "#06D6A0",
  Qualified: "#FFC145",
  Proposal: "#F78C6B",
  Negotiation: "#118AB2",
  Won: "#073B4C",
  Lost: "#CDD8DB",
};

/** A color mixed with white. */
export const tint = (color: string, percentage: number): string => `color-mix(in srgb, ${color} ${percentage}%, white)`;

/** The pale background of a stage's column on the pipeline. */
export const columnTint = (stage: StageName): string =>
  tint(STAGE_COLOR[stage], stage === "Won" ? 16 : stage === "Lost" ? 55 : 26);

export const STAGE_ORDER = Object.keys(STAGE_COLOR) as StageName[];

export const isOpen = (stage: StageName): boolean => stage !== "Won" && stage !== "Lost";

export type StageFields = Pick<Deal, "stage" | "probability" | "close_date" | "expected_close_date" | "is_late">;

/**
 * What a new stage does to a deal, shown before it's saved: its probability (D2, D3), its close date (D4, D5) and
 * whether it's late (D8). The backend decides, and its answer replaces this one.
 */
export function applyStage<T extends StageFields>(deal: T, stage: StageName, stages: Stage[], today: string): T {
  if (stage === deal.stage) return deal;
  const usual = stages.find(({ name }) => name === stage);
  const closeDate = isOpen(stage) ? deal.expected_close_date : today;
  return {
    ...deal,
    stage,
    probability: usual?.probability ?? deal.probability,
    close_date: closeDate,
    is_late: isOpen(stage) && closeDate < today,
  };
}

/** The first order of a list of deals: by stage, then by close date, soonest first. */
export const byStageAndDate = (a: Deal, b: Deal): number =>
  STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) ||
  a.close_date.localeCompare(b.close_date) ||
  a.id - b.id;
