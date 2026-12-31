import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type {
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  DealDetail,
  Organization,
  OrganizationDetail,
  Stage,
  StageName,
} from "@/api/types";

/** The kinds of record that have a page of their own. */
export type RecordKind = "organizations" | "contacts" | "deals";

type Lists = { organizations: Organization[]; contacts: Contact[]; deals: Deal[] };
type Details = { organizations: OrganizationDetail; contacts: ContactDetail; deals: DealDetail };

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => api<Dashboard>("GET", "/dashboard") });

export const useStages = () =>
  useQuery({ queryKey: ["stages"], queryFn: () => api<Stage[]>("GET", "/stages"), staleTime: Infinity });

export const useRecords = <K extends RecordKind>(kind: K) =>
  useQuery({ queryKey: [kind], queryFn: () => api<Lists[K]>("GET", `/${kind}`) });

/** What's shown while something loads, when it's there and when it can't be. A query is one of these. */
export type Loading<T> = { data: T | undefined; error: unknown; isFetching: boolean; refetch: () => unknown };

/** The deals and the stages as one, because the pipeline needs both. "Try again" loads both. */
export function useBoard(): Loading<{ deals: Deal[]; stages: Stage[] }> {
  const deals = useRecords("deals");
  const stages = useStages();
  return {
    data: deals.data && stages.data && { deals: deals.data, stages: stages.data },
    error: deals.error ?? stages.error,
    isFetching: deals.isFetching || stages.isFetching,
    refetch: () => Promise.all([deals.refetch(), stages.refetch()]),
  };
}

export const useRecord = <K extends RecordKind>(kind: K, id: string | number) =>
  useQuery({
    queryKey: [kind, String(id)],
    queryFn: () => api<Details[K]>("GET", `/${kind}/${encodeURIComponent(id)}`),
  });

type Save<V> = { id?: number; values: V };

/** Adds a record, or edits it when there's an id. After any change, everything on the screen is loaded again (A4). */
export function useSave<T, V extends object = object>(kind: RecordKind | "activities") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: Save<V>) =>
      id === undefined ? api<T>("POST", `/${kind}`, values) : api<T>("PATCH", `/${kind}/${id}`, values),
    onSuccess: () => client.invalidateQueries(),
  });
}

export function useDelete(kind: RecordKind | "activities") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>("DELETE", `/${kind}/${id}`),
    onSuccess: (_, id) => {
      // The deleted record may still be on the screen for a moment. Loading it again would only fail.
      const isDeleted = (key: readonly unknown[]) => key[0] === kind && key[1] === String(id);
      return client.invalidateQueries({ predicate: ({ queryKey }) => !isDeleted(queryKey) });
    },
  });
}

/** Moves a card on the pipeline. The board loads itself again, after the last of its saves. */
export const moveDeal = (id: number, stage: StageName, before_deal_id: number | null) =>
  api<Deal>("POST", `/deals/${id}/move`, { stage, before_deal_id });
