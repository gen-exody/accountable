import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { vi } from "vitest";
import { queryClient } from "@/api/client";
import { STAGES } from "@/test-data";

type Answer = { status: number; body: unknown };
export type SentRequest = { method: string; path: string; body: unknown };

/** For a request the backend refuses. */
export const refusal = (message: string, fields: Record<string, string>): Answer => ({
  status: 422,
  body: { message, fields },
});

/**
 * Shows part of the app at an address, with set answers in place of the backend. Answers are by request, such as
 * `GET /deals`. Returns the changes that were sent.
 */
export function show(element: ReactNode, address: string, answers: Record<string, unknown> = {}) {
  const sent: SentRequest[] = [];
  const all: Record<string, unknown> = {
    "GET /stages": STAGES,
    "GET /organizations": [],
    "GET /contacts": [],
    ...answers,
  };
  vi.stubGlobal("fetch", async (url: string, { method, body }: RequestInit) => {
    const path = url.replace("/api", "");
    const answer = all[`${method} ${path}`];
    if (answer === undefined) throw new Error(`The test has no answer for ${method} ${path}`);
    if (method !== "GET") sent.push({ method: method!, path, body: body ? JSON.parse(String(body)) : undefined });
    const { status, body: content } = isRefusal(answer) ? answer : { status: 200, body: answer };
    return new Response(JSON.stringify(content), { status });
  });
  queryClient.clear();
  const router = createMemoryRouter([{ path: "*", element }], { initialEntries: [address] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { sent, router };
}

const isRefusal = (answer: unknown): answer is Answer =>
  typeof answer === "object" && answer !== null && "status" in answer && "body" in answer;
