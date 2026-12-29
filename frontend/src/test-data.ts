import type { Deal, Stage } from "@/api/types";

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
