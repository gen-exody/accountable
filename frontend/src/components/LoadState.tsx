import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ApiError, messageOf } from "@/api/client";
import { Button } from "@/components/ui/button";

type Props<T> = {
  query: UseQueryResult<T>;
  /** What to say when the record doesn't exist (A7). */
  missing?: { kind: string; list: string; listName: string };
  children: (data: T) => ReactNode;
};

/** Shows a page's data once it's loaded. Says so when it can't be, and offers "Try again" (A5). */
export function LoadState<T>({ query, missing, children }: Props<T>) {
  const { data, error, refetch, isFetching } = query;
  if (missing && error instanceof ApiError && error.status === 404) {
    return (
      <div className="panel grid justify-items-center gap-3 px-6 py-24 text-center">
        <h1 className="text-[22px]">We couldn't find that {missing.kind}</h1>
        <p className="text-ink-2">It may have been deleted.</p>
        <Link to={missing.list} className="text-link">
          Back to {missing.listName}
        </Link>
      </div>
    );
  }
  const tryAgain = (
    <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
      Try again
    </Button>
  );
  if (data === undefined) {
    if (!error) return null;
    return (
      <div role="alert" className="panel grid justify-items-center gap-5 px-6 py-24 text-center">
        <p className="max-w-[30em] text-lg font-semibold text-balance">{messageOf(error)}</p>
        {tryAgain}
      </div>
    );
  }
  return (
    <>
      {/* What's on the screen stays, so nothing typed in an open form is lost */}
      {error && (
        <div role="alert" className="panel mb-3.5 flex items-center justify-between gap-4 px-5 py-3">
          <p>{messageOf(error)} What you see may be out of date.</p>
          {tryAgain}
        </div>
      )}
      {children(data)}
    </>
  );
}
