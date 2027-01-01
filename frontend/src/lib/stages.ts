import type { Deal, Stage, StageName } from "@/api/types";

/** Each stage's color, the same everywhere. The values are in `index.css`. */
export const STAGE_COLOR: Record<StageName, string> = {
  New: "var(--stage-new)",
  Qualified: "var(--stage-qualified)",
  Proposal: "var(--stage-proposal)",
  Negotiation: "var(--stage-negotiation)",
  Won: "var(--stage-won)",
  Lost: "var(--stage-lost)",
};

/** A color mixed with the panel's. The share is the name of the token that says how much of the color there is. */
export const tint = (color: string, share: string): string =>
  `color-mix(in srgb, ${color} var(${share}), var(--panel))`;

/** The background of a stage's column on the pipeline, which is stronger while a card is held over it. */
export const columnTint = (stage: StageName, isUnderCard: boolean): string =>
  tint(STAGE_COLOR[stage], `--stage-${stage.toLowerCase()}-column${isUnderCard ? "-over" : ""}`);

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
