import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, messageOf } from "@/api/client";

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";

const backend = vi.fn<typeof fetch>();
beforeEach(() => {
  backend.mockReset();
  vi.stubGlobal("fetch", backend);
});

const answers = (status: number, body: string | null) => backend.mockResolvedValue(new Response(body, { status }));
const errorFrom = (request: Promise<unknown>) =>
  request.then(
    () => expect.unreachable("The request should have failed"),
    (error: unknown) => error,
  );

describe("a request", () => {
  it("sends a change as JSON, and returns the answer", async () => {
    answers(200, '{"id":1,"name":"Dock lights"}');
    expect(await api("PATCH", "/deals/1", { name: "Dock lights" })).toEqual({ id: 1, name: "Dock lights" });
    expect(backend).toHaveBeenCalledExactlyOnceWith("/api/deals/1", {
      method: "PATCH",
      body: '{"name":"Dock lights"}',
      headers: { "Content-Type": "application/json" },
    });
  });

  it("has no body when there's nothing to send", async () => {
    answers(200, "[]");
    expect(await api("GET", "/deals")).toEqual([]);
    expect(backend).toHaveBeenCalledExactlyOnceWith("/api/deals", { method: "GET" });
  });

  it("can be answered with nothing, as a delete is", async () => {
    answers(204, null);
    expect(await api("DELETE", "/deals/1")).toBeUndefined();
  });
});

describe("a request that fails", () => {
  it("says what the backend said, with a message for each field", async () => {
    answers(422, '{"message":"Enter a name.","fields":{"name":"Enter a name."}}');
    const error = await errorFrom(api("POST", "/deals", {}));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, fields: { name: "Enter a name." } });
    expect(messageOf(error)).toBe("Enter a name.");
  });

  it("has no fields when the problem isn't with one", async () => {
    answers(404, '{"message":"We couldn\'t find that deal."}');
    const error = await errorFrom(api("GET", "/deals/99"));
    expect(error).toMatchObject({ status: 404, fields: {} });
    expect(messageOf(error)).toBe("We couldn't find that deal.");
  });

  it.each([
    ["there's no connection", () => backend.mockRejectedValue(new TypeError("Failed to fetch"))],
    ["a web page comes back instead", () => answers(502, "<h1>Bad gateway</h1>")],
    ["the answer has no message", () => answers(500, "{}")],
    ["the answer is empty", () => answers(500, null)],
  ])("says the backend can't be reached when %s (A5)", async (_, fail) => {
    fail();
    const error = await errorFrom(api("GET", "/deals"));
    expect(error).toMatchObject({ status: 0, fields: {} });
    expect(messageOf(error)).toBe(UNREACHABLE);
  });
});

it("never shows the user the words of an unexpected error", () => {
  expect(messageOf(new TypeError("x is undefined"))).toBe(UNREACHABLE);
  expect(messageOf(undefined)).toBe(UNREACHABLE);
});
