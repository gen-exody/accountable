import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import { useRef, useState, type ReactNode } from "react";
import type { Deal, Stage, StageName } from "@/api/types";
import { BoardTotals } from "@/components/pipeline/BoardTotals";
import { PipelineColumn } from "@/components/pipeline/PipelineColumn";
import { cardsIn, idBelow, moveDeal } from "@/lib/board";
import { today } from "@/lib/format";

type Props = {
  deals: Deal[];
  stages: Stage[];
  onAdd: (stage: StageName) => void;
  /** Saves a move. Says what went wrong itself, and never rejects. */
  onMove: (deal: Deal, stage: StageName, beforeDealId: number | null) => Promise<void>;
  /** Loads the saved board. */
  onReload: () => Promise<Deal[] | undefined>;
  /** What to show in front of the empty columns when there are no deals at all (A6). */
  whenEmpty: ReactNode;
};

const INSTRUCTIONS =
  "Press Enter to open the deal. Press Space to lift the card, the arrow keys to move it, Space again to drop it, or Escape to put it back.";

/**
 * The board. It has its own copy of the cards and changes it the moment a card is dropped, because the data layer's copy
 * changes too late and the card would jump back. The saved board replaces it after the last save.
 */
export function PipelineBoard({ deals, stages, onAdd, onMove, onReload, whenEmpty }: Props) {
  const [board, setBoard] = useState({ cards: deals, loaded: deals, isHeld: false });
  // What's loaded while the board is held waits until it's let go
  if (deals !== board.loaded) setBoard({ ...board, loaded: deals, cards: board.isHeld ? board.cards : deals });
  const { cards } = board;
  const dragging = useRef(false);
  const waiting = useRef(0);
  const lastSave = useRef(Promise.resolve());

  const isIdle = () => !dragging.current && waiting.current === 0;

  /** Keeps the board as the user has it, from when a card is lifted until the last save is done. */
  const hold = (held?: Deal[]) => setBoard((current) => ({ ...current, cards: held ?? current.cards, isHeld: true }));
  const letGo = (fresh?: Deal[]) => setBoard(({ loaded }) => ({ cards: fresh ?? loaded, loaded, isHeld: false }));

  /** Sends the saves one at a time, in order. */
  function save(deal: Deal, stage: StageName, beforeDealId: number | null) {
    waiting.current += 1;
    lastSave.current = lastSave.current.then(async () => {
      await onMove(deal, stage, beforeDealId);
      const fresh = waiting.current === 1 ? await onReload() : undefined;
      waiting.current -= 1;
      if (isIdle()) letGo(fresh);
    });
  }

  function handleDragEnd({ draggableId, source, destination }: DropResult) {
    dragging.current = false;
    const id = Number(draggableId);
    const deal = cards.find((card) => card.id === id);
    const isBack = destination?.droppableId === source.droppableId && destination.index === source.index;
    if (!deal || !destination || isBack) {
      if (isIdle()) letGo();
      return;
    }
    const stage = destination.droppableId as StageName;
    const moved = moveDeal(cards, { id, stage, index: destination.index }, stages, today());
    hold(moved);
    save(deal, stage, idBelow(moved, id));
  }

  return (
    <>
      <BoardTotals deals={cards} />
      <DragDropContext
        dragHandleUsageInstructions={INSTRUCTIONS}
        onBeforeDragStart={() => {
          dragging.current = true;
          hold();
        }}
        onDragEnd={handleDragEnd}
      >
        {/* Columns are a whole number of pixels wide. With part of a pixel, the library thinks the cards don't fit in
            their column, and the arrow keys can't move a card to another one. The gaps are 10px. The 49.9 is because
            Chrome can work out an exact 209 as a hair under it, and rounding down would then lose a pixel. */}
        <div className="relative grid min-h-0 flex-1 grid-cols-[repeat(6,round(down,calc((100%-49.9px)/6),1px))] justify-between">
          {stages.map(({ name }) => (
            <PipelineColumn key={name} stage={name} cards={cardsIn(cards, name)} onAdd={onAdd} />
          ))}
          {cards.length === 0 && (
            <div className="panel absolute top-1/2 left-1/2 w-[560px] -translate-x-1/2 -translate-y-1/2">
              {whenEmpty}
            </div>
          )}
        </div>
      </DragDropContext>
    </>
  );
}
