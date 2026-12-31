import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useRecordDialogs } from "@/lib/dialogs";
import { aDeal } from "@/test-data";

it("has one dialog open at a time, for the record it was opened for", () => {
  const { result: dialogs } = renderHook(() => useRecordDialogs());
  const [dock, barn] = [aDeal(), aDeal({ id: 2, name: "Barn sensors" })];
  expect(dialogs.current.open).toBeNull();
  act(() => dialogs.current.edit(dock));
  expect(dialogs.current.open).toEqual({ mode: "edit", record: dock });
  act(() => dialogs.current.remove(barn));
  expect(dialogs.current.open).toEqual({ mode: "delete", record: barn });
  act(() => dialogs.current.add());
  expect(dialogs.current.open).toEqual({ mode: "add" });
  act(() => dialogs.current.close());
  expect(dialogs.current.open).toBeNull();
});
