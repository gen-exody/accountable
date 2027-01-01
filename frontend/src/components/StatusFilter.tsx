import type { Contact, ContactStatus } from "@/api/types";
import { cn } from "@/lib/utils";

const OPTIONS: { status: ContactStatus | null; label: string }[] = [
  { status: null, label: "All" },
  { status: "Lead", label: "Leads" },
  { status: "Qualified", label: "Qualified" },
  { status: "Customer", label: "Customers" },
];

type Props = {
  /** The contacts the search found, so each number is the number of rows that filter would show. */
  contacts: Contact[];
  status: ContactStatus | null;
  onChange: (status: ContactStatus | null) => void;
};

/** All, Leads, Qualified or Customers, with the number in each (C1). */
export function StatusFilter({ contacts, status, onChange }: Props) {
  return (
    <div role="group" aria-label="Status" className="mb-3.5 flex gap-1.5">
      {OPTIONS.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={status === option.status}
          onClick={() => onChange(option.status)}
          className={cn(
            "flex h-8 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
            status === option.status ? "bg-inverse text-on-inverse" : "bg-panel hover:bg-secondary",
          )}
        >
          {option.label}
          <span className={cn("num font-medium", status === option.status ? "text-on-inverse-2" : "text-ink-2")}>
            {contacts.filter((contact) => !option.status || contact.status === option.status).length}
          </span>
        </button>
      ))}
    </div>
  );
}
