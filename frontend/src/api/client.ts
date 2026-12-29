import { QueryClient } from "@tanstack/react-query";

// "always" because the backend is on this computer: Accountable works with the network off.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: "always", retry: false },
    mutations: { networkMode: "always", retry: false },
  },
});

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";

/** What went wrong, in words that can be shown to the user, with a message for each field that has a problem. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const messageOf = (error: unknown): string => (error instanceof ApiError ? error.message : UNREACHABLE);

export async function api<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new ApiError(UNREACHABLE, 0);
  }
  if (response.status === 204) return undefined as T;
  const answer = await response.json().catch(() => null);
  if (response.ok) return answer as T;
  // Every error from the backend has a message. Without one, something in between answered instead.
  if (typeof answer?.message !== "string") throw new ApiError(UNREACHABLE, 0);
  throw new ApiError(answer.message, response.status, answer.fields);
}
