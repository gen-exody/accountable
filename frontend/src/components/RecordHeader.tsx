import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = { name: string; onEdit: () => void; onDelete: () => void; children?: ReactNode };

/** The top of a record's page: its name, its labels, and Edit and Delete. */
export function RecordHeader({ name, onEdit, onDelete, children }: Props) {
  return (
    <header className="mb-3.5 flex items-start gap-2.5">
      <div className="mr-auto flex min-h-9 min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-[22px] tracking-[-0.01em] wrap-anywhere">{name}</h1>
        {children}
      </div>
      <Button variant="outline" onClick={onEdit}>
        <Pencil aria-hidden />
        Edit
      </Button>
      <Button variant="outline" onClick={onDelete}>
        <Trash2 aria-hidden />
        Delete
      </Button>
    </header>
  );
}
