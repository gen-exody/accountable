import type { ActivityEntry, Contact, Dashboard, Deal, Organization, Stage, StageChangeEntry } from "@/api/types";

/** Records for the unit tests. */
export const STAGES: Stage[] = [
  { name: "New", probability: 10, is_open: true },
  { name: "Qualified", probability: 25, is_open: true },
  { name: "Proposal", probability: 50, is_open: true },
  { name: "Negotiation", probability: 75, is_open: true },
  { name: "Won", probability: 100, is_open: false },
  { name: "Lost", probability: 0, is_open: false },
];

export const aDeal = (changes: Partial<Deal> = {}): Deal => ({
  id: 1,
  name: "Dock cameras",
  organization_id: 1,
  organization_name: "Tidewater Marine",
  main_contact_id: 1,
  main_contact_name: "Greta Olsen",
  stage: "New",
  value_cents: 1_960_000,
  probability: 10,
  close_date: "2027-01-06",
  expected_close_date: "2027-01-06",
  is_late: false,
  position: 0,
  ...changes,
});

export const anOrganization = (changes: Partial<Organization> = {}): Organization => ({
  id: 1,
  name: "Tidewater Marine",
  website: "https://tidewatermarine.example.com",
  industry: "Shipping",
  notes: null,
  contact_count: 1,
  open_deal_count: 1,
  ...changes,
});

export const aContact = (changes: Partial<Contact> = {}): Contact => ({
  id: 1,
  name: "Greta Olsen",
  email: "greta.olsen@example.com",
  phone: "(206) 555-0110",
  job_title: "Harbor manager",
  status: "Lead",
  organization_id: 1,
  organization_name: "Tidewater Marine",
  ...changes,
});

export const anActivity = (changes: Partial<ActivityEntry> = {}): ActivityEntry => ({
  kind: "activity",
  id: 1,
  at: "2026-12-21T18:00:00Z",
  contact: null,
  deal: { id: 1, name: "Dock cameras" },
  type: "Call",
  description: "Greta wants a second quote.",
  follow_up_date: null,
  done: false,
  is_overdue: false,
  ...changes,
});

export const aStageChange = (changes: Partial<StageChangeEntry> = {}): StageChangeEntry => ({
  kind: "stage_change",
  id: 1,
  at: "2026-12-20T18:00:00Z",
  contact: null,
  deal: { id: 1, name: "Dock cameras" },
  from_stage: "New",
  to_stage: "Qualified",
  ...changes,
});

/** A dashboard with nothing on it yet. */
export const aDashboard = (changes: Partial<Dashboard> = {}): Dashboard => ({
  is_empty: false,
  due_today: 0,
  overdue: 0,
  late: 0,
  attention: { overdue: [], today: [], coming_up: [] },
  figures: {
    revenue_this_month_cents: 0,
    revenue_last_month_cents: 0,
    deals_won_this_month: 0,
    deals_won_last_month: 0,
    open_pipeline_cents: 0,
    open_deal_count: 0,
    expected_revenue_cents: 0,
  },
  months: [],
  funnel: [],
  open_by_stage: [],
  recent: [],
  ...changes,
});
