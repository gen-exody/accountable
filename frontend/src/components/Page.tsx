import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The space beside the sidebar. Sets the browser tab's title. */
export function Page({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title === "Dashboard" ? "Accountable" : `${title} | Accountable`;
  }, [title]);
  return <main className={cn("min-w-0 px-5 pt-[18px] pb-5", className)}>{children}</main>;
}
