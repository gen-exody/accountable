import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "@/api/client";
import { useDashboard, useDelete, useRecord, useRecords, useSave, useStages } from "@/api/hooks";

/** What the backend was asked, such as `GET /deals`. */
let asked: string[] = [];
let refuses: string | undefined;
beforeEach(() => {
  asked = [];
  refuses = undefined;
  queryClient.clear();
  vi.stubGlobal("fetch", async (url: string, { method }: RequestInit) => {
    const request = `${method} ${url.replace("/api", "")}`;
    asked.push(request);
    if (request === refuses) return new Response('{"message":"No."}', { status: 422 });
    return new Response("{}");
  });
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

/** Uses hooks in a screen, and waits until everything on it is loaded. */
async function onScreen<T>(hooks: () => T) {
  const { result } = renderHook(hooks, { wrapper });
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  return result;
}

const onlyLoads = () => asked.filter((request) => request.startsWith("GET")).sort();

describe("saving", () => {
  it("adds a record without an id, and edits the one with it", async () => {
    const save = await onScreen(() => useSave("contacts"));
    await act(() => save.current.mutateAsync({ values: { name: "Greta Olsen" } }));
    await act(() => save.current.mutateAsync({ id: 7, values: { name: "Greta Olsen" } }));
    expect(asked).toEqual(["POST /contacts", "PATCH /contacts/7"]);
  });

  it("loads everything on the screen again (A4)", async () => {
    const screen = await onScreen(() => ({
      dashboard: useDashboard(),
      contact: useRecord("contacts", 1),
      deals: useRecords("deals"),
      save: useSave("activities"),
    }));
    asked = [];
    await act(() => screen.current.save.mutateAsync({ id: 3, values: { done: true } }));
    expect(asked[0]).toBe("PATCH /activities/3");
    expect(onlyLoads()).toEqual(["GET /contacts/1", "GET /dashboard", "GET /deals"]);
  });

  it("loads nothing again when it's refused, because nothing changed", async () => {
    const screen = await onScreen(() => ({ deals: useRecords("deals"), save: useSave("deals") }));
    asked = [];
    refuses = "PATCH /deals/1";
    await act(() => expect(screen.current.save.mutateAsync({ id: 1, values: {} })).rejects.toThrow("No."));
    expect(asked).toEqual(["PATCH /deals/1"]);
  });
});

describe("deleting", () => {
  it("loads everything again except the record that's gone (A4)", async () => {
    const screen = await onScreen(() => ({
      contacts: useRecords("contacts"),
      deleted: useRecord("contacts", 1),
      otherContact: useRecord("contacts", 2),
      dealWithTheSameId: useRecord("deals", "1"),
      remove: useDelete("contacts"),
    }));
    asked = [];
    await act(() => screen.current.remove.mutateAsync(1));
    expect(asked[0]).toBe("DELETE /contacts/1");
    expect(onlyLoads()).toEqual(["GET /contacts", "GET /contacts/2", "GET /deals/1"]);
  });
});

describe("loading", () => {
  it("asks for the records each time a screen opens, but for the stages only once", async () => {
    const useScreen = () => ({ deals: useRecords("deals"), stages: useStages() });
    await onScreen(useScreen);
    await onScreen(useScreen);
    expect(onlyLoads()).toEqual(["GET /deals", "GET /deals", "GET /stages"]);
  });

  it("keeps an odd web address from asking for something else (A7)", async () => {
    await onScreen(() => useRecord("deals", "../contacts?x=1"));
    expect(asked).toEqual(["GET /deals/..%2Fcontacts%3Fx%3D1"]);
  });
});
