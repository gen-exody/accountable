import { Droppable } from "@hello-pangea/dnd";
import { Plus } from "lucide-react";
import type { Deal, StageName } from "@/api/types";
import { DealCard } from "@/components/pipeline/DealCard";
import { StageLabel } from "@/components/StageLabel";
import { totalsOf } from "@/lib/board";
import { money, wholeDollars } from "@/lib/format";
import { columnTint, STAGE_COLOR, tint } from "@/lib/stages";

type Props = { stage: StageName; cards: Deal[]; onAdd: (stage: StageName) => void };

/** One stage. Only the cards scroll, so the heading and figures stay in view (P7). */
export function PipelineColumn({ stage, cards, onAdd }: Props) {
  const totals = totalsOf(cards);
  return (
    <Droppable droppableId={stage}>
      {(provided, snapshot) => (
        <section
          aria-label={stage}
          className="flex min-h-0 min-w-0 flex-col rounded-xl px-2 pt-3 transition-colors duration-150"
          style={{
            background: snapshot.isDraggingOver
              ? tint(STAGE_COLOR[stage], stage === "Lost" ? 85 : 42)
              : columnTint(stage),
          }}
        >
          <header className="px-1.5 pb-2.5">
            <div className="flex items-center gap-[7px]">
              <h2 className="text-sm">
                <StageLabel stage={stage} />
              </h2>
              <span className="num text-[13px] font-medium" data-testid="count">
                {totals.count}
              </span>
              <button
                type="button"
                aria-label={`Add a deal to ${stage}`}
                title="Add deal"
                onClick={() => onAdd(stage)}
                className="ml-auto grid size-6 place-items-center rounded-[7px] bg-panel transition-colors hover:bg-ink hover:text-white"
              >
                <Plus aria-hidden className="size-[15px]" />
              </button>
            </div>
            <p className="mt-1 text-xs leading-normal">
              <span className="num text-[13px] font-semibold wrap-anywhere" data-testid="value">
                {money(totals.value_cents)}
              </span>
              <br />
              <span className="num wrap-anywhere" data-testid="expected">
                {wholeDollars(totals.expected_cents)}
              </span>{" "}
              expected
            </p>
          </header>
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            data-testid="cards"
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-1"
          >
            {cards.map((deal, index) => (
              <DealCard key={deal.id} deal={deal} index={index} />
            ))}
            {provided.placeholder}
          </div>
        </section>
      )}
    </Droppable>
  );
}
