import { useCallback, useState } from "react";

type Open<T> = { mode: "add"; record?: undefined } | { mode: "edit" | "delete"; record: T };

/** Which of a page's dialogs is open, and for which record. */
export function useRecordDialogs<T>() {
  const [open, setOpen] = useState<Open<T> | null>(null);
  return {
    open,
    add: useCallback(() => setOpen({ mode: "add" }), []),
    edit: useCallback((record: T) => setOpen({ mode: "edit", record }), []),
    remove: useCallback((record: T) => setOpen({ mode: "delete", record }), []),
    close: useCallback(() => setOpen(null), []),
  };
}
