import { Draggable } from "@hello-pangea/dnd";
import { memo } from "react";
import { Link } from "react-router";
import type { Deal } from "@/api/types";
import { LateBadge } from "@/components/LateBadge";
import { date, money, percent } from "@/lib/format";
import { STAGE_COLOR, tint } from "@/lib/stages";
import { cn } from "@/lib/utils";

/** A deal on the board. It's a link: a click or Enter opens the deal, and Space lifts the card. */
export const DealCard = memo(function DealCard({ deal, index }: { deal: Deal; index: number }) {
  const color = STAGE_COLOR[deal.stage];
  return (
    <Draggable draggableId={String(deal.id)} index={index}>
      {(provided, snapshot) => (
        <Link
          ref={provided.innerRef}
          to={`/deals/${deal.id}`}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          role={undefined}
          style={{
            ...provided.draggableProps.style,
            ...(snapshot.isDropAnimating && { transitionDuration: "0.2s" }),
          }}
          className={cn(
            "mb-[7px] block cursor-grab rounded-[9px] px-[11px] pt-[9px] pb-2.5 leading-[1.35] -outline-offset-2",
            snapshot.isDragging ? "bg-raised shadow-xl shadow-shadow/30" : "bg-panel",
          )}
        >
          <span className="block text-[13px] font-semibold wrap-anywhere">{deal.name}</span>
          <span className="block min-h-[1.35em] text-[12px] wrap-anywhere text-ink-2">{deal.organization_name}</span>
          <span className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[12px]">
            <span className="num text-[13px] font-semibold">{money(deal.value_cents)}</span>
            {deal.is_late && <LateBadge />}
          </span>
          <span className="num mt-[7px] grid grid-cols-[1fr_34px] items-center gap-2 text-right text-[12px]">
            <span
              className="block h-1.5 overflow-hidden rounded-[3px]"
              style={{ background: tint(color, "--probability-rest") }}
            >
              <span className="block h-full" style={{ width: percent(deal.probability), background: color }} />
            </span>
            {percent(deal.probability)}
          </span>
          <span className="num block text-[12px] text-ink-2">{date(deal.close_date)}</span>
        </Link>
      )}
    </Draggable>
  );
});
