import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { messageOf } from "@/api/client";
import { moveDeal, useBoard } from "@/api/hooks";
import type { Deal, StageName } from "@/api/types";
import { DealForm } from "@/components/DealForm";
import { EmptyState } from "@/components/EmptyState";
import { LoadState } from "@/components/LoadState";
import { Page } from "@/components/Page";
import { PipelineBoard } from "@/components/pipeline/PipelineBoard";
import { withSaved } from "@/lib/board";

/** The board, connected to the deals list and the stages. */
export function PipelinePage() {
  const query = useBoard();
  const client = useQueryClient();
  const [addingTo, setAddingTo] = useState<StageName | null>(null);

  const move = useCallback(
    async (deal: Deal, stage: StageName, beforeDealId: number | null) => {
      try {
        const saved = await moveDeal(deal.id, stage, beforeDealId);
        // If the board can't be loaded again, the move is still on it
        client.setQueryData<Deal[]>(["deals"], (deals) => deals && withSaved(deals, saved));
        if (stage !== deal.stage) toast.success(`${deal.name} moved to ${stage}`);
      } catch (error) {
        toast.error(`${deal.name} wasn't moved. ${messageOf(error)}`);
      }
    },
    [client],
  );

  /** Like after any other save, everything that's loaded is out of date, not only the board. */
  const reload = useCallback(async () => {
    await client.invalidateQueries();
    return client.getQueryData<Deal[]>(["deals"]);
  }, [client]);

  return (
    <Page title="Pipeline" className="flex h-screen min-h-[560px] flex-col gap-3.5">
      <LoadState query={query}>
        {({ deals, stages }) => (
          <PipelineBoard
            deals={deals}
            stages={stages}
            onAdd={setAddingTo}
            onMove={move}
            onReload={reload}
            whenEmpty={
              <EmptyState
                message="No deals yet. Add the first sale you're working on."
                action="Add deal"
                onAction={() => setAddingTo("New")}
              />
            }
          />
        )}
      </LoadState>
      {addingTo && <DealForm stage={addingTo} onClose={() => setAddingTo(null)} />}
    </Page>
  );
}
