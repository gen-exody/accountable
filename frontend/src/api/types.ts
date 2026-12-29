/** The shapes the API returns. Money is whole cents, dates are `2026-12-28`, times are UTC ending in `Z`. */

export type StageName = "New" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";
export type ContactStatus = "Lead" | "Qualified" | "Customer";
export type ActivityType = "Note" | "Call" | "Email";

export type Stage = { name: StageName; probability: number; is_open: boolean };

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
};

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  status: ContactStatus;
  organization_id: number | null;
  organization_name: string | null;
};

export type Deal = {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  main_contact_id: number | null;
  main_contact_name: string | null;
  stage: StageName;
  value_cents: number;
  probability: number;
  close_date: string;
  /** The date that comes back when the deal reopens. Can only be read. */
  expected_close_date: string;
  is_late: boolean;
  position: number;
};

export type RecordLink = { id: number; name: string };

type EntryBase = { id: number; at: string; contact: RecordLink | null; deal: RecordLink | null };
export type ActivityEntry = EntryBase & {
  kind: "activity";
  type: ActivityType;
  description: string;
  follow_up_date: string | null;
  done: boolean;
  is_overdue: boolean;
};
export type StageChangeEntry = EntryBase & { kind: "stage_change"; from_stage: StageName; to_stage: StageName };
export type TimelineEntry = ActivityEntry | StageChangeEntry;

export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] };
export type ContactDetail = Contact & { deals: Deal[]; timeline: TimelineEntry[]; activity_count: number };
export type DealDetail = Deal & { timeline: TimelineEntry[]; activity_count: number };

export type AttentionItem =
  | { kind: "follow_up"; date: string; activity: ActivityEntry }
  | { kind: "late_deal"; date: string; deal: Deal };

export type StageFigure = { stage: StageName; value_cents: number };
export type OpenStageFigure = StageFigure & { deal_count: number; expected_revenue_cents: number };
export type MonthFigure = { month: string; revenue_cents: number; deals_won: number };

export type Dashboard = {
  is_empty: boolean;
  due_today: number;
  overdue: number;
  late: number;
  attention: { overdue: AttentionItem[]; today: AttentionItem[]; coming_up: AttentionItem[] };
  figures: {
    revenue_this_month_cents: number;
    revenue_last_month_cents: number;
    deals_won_this_month: number;
    deals_won_last_month: number;
    open_pipeline_cents: number;
    open_deal_count: number;
    expected_revenue_cents: number;
  };
  months: MonthFigure[];
  funnel: StageFigure[];
  open_by_stage: OpenStageFigure[];
  recent: TimelineEntry[];
};
