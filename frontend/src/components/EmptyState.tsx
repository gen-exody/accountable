import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = { message: string; action: string; onAction: () => void; children?: ReactNode };

/** What an empty screen says, with its Add button (A6). */
export function EmptyState({ message, action, onAction, children }: Props) {
  return (
    <div className="grid justify-items-center gap-5 px-6 py-24 text-center">
      <p className="max-w-[24em] font-serif text-[28px] leading-[1.2] text-balance">{message}</p>
      <div className="flex gap-2.5">
        <Button onClick={onAction}>
          <Plus aria-hidden />
          {action}
        </Button>
        {children}
      </div>
    </div>
  );
}
