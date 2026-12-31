import type { ContactStatus } from "@/api/types";
import { cn } from "@/lib/utils";

const STYLE: Record<ContactStatus, string> = {
  Lead: "bg-secondary text-ink",
  Qualified: "bg-[#ffeccb] text-ink",
  Customer: "bg-[#cdf7ec] text-ink",
};

export function ContactStatusLabel({ status }: { status: ContactStatus }) {
  return (
    <span className={cn("inline-block rounded-[6px] px-2 py-1 text-xs leading-none font-semibold", STYLE[status])}>
      {status}
    </span>
  );
}
