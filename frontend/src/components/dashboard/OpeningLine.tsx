import { Plus } from "lucide-react";
import type { Dashboard } from "@/api/types";
import { Button } from "@/components/ui/button";
import { openingLine } from "@/lib/wording";

type Props = { dashboard: Dashboard; onAddDeal: () => void; onAddContact: () => void };

/** What needs doing today, in one sentence (B1). In an empty CRM, how to start (A6). */
export function OpeningLine({ dashboard, onAddDeal, onAddContact }: Props) {
  return (
    <header className="flex flex-none items-center gap-2.5">
      <h1 className="mr-auto font-serif text-[31px] leading-[1.15] font-normal">
        {dashboard.is_empty ? "Add your first deal to see how sales are going." : openingLine(dashboard)}
      </h1>
      {dashboard.is_empty && (
        <>
          <Button variant="outline" onClick={onAddContact}>
            <Plus aria-hidden />
            Add contact
          </Button>
          <Button onClick={onAddDeal}>
            <Plus aria-hidden />
            Add deal
          </Button>
        </>
      )}
    </header>
  );
}
