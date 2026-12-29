import type { StageName } from "@/api/types";
import { STAGE_COLOR } from "@/lib/stages";

/** The stage's dot and name. */
export function StageLabel({ stage }: { stage: StageName }) {
  return (
    <span className="inline-flex items-center gap-[7px] whitespace-nowrap">
      <span aria-hidden className="size-2.5 flex-none rounded-full" style={{ background: STAGE_COLOR[stage] }} />
      {stage}
    </span>
  );
}
