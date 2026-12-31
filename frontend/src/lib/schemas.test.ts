import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ZodType } from "zod";
import { activitySchema, contactSchema, dealSchema, organizationSchema } from "@/lib/schemas";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
});
afterEach(() => {
  vi.useRealTimers();
});

/** What's wrong with each field, or an empty object when nothing is. */
function problems(schema: ZodType, values: object): Record<string, string> {
  const { error } = schema.safeParse(values);
  return Object.fromEntries((error?.issues ?? []).map(({ path, message }) => [path.join("."), message]));
}

const organization = { name: "Harbor Foods", website: "", industry: "", notes: "" };
const contact = { name: "Maya Chen", email: "", phone: "", job_title: "", status: "Lead", organization_id: null };
const deal = {
  name: "Dock cameras",
  value: "19,600",
  stage: "New",
  probability: "10",
  close_date: "2027-01-06",
  organization_id: null,
  main_contact_id: null,
};
const activity = {
  type: "Call",
  description: "Called Maya.",
  happened_at: "2026-12-28T09:30",
  follow_up_date: "",
  done: false,
};

const SHORT = "Keep this to 200 characters or fewer.";
const LONG = "Keep this to 5,000 characters or fewer.";

describe("every form", () => {
  it("accepts the required fields alone, and saves the empty ones as nothing", () => {
    expect(organizationSchema.parse(organization)).toEqual({
      name: "Harbor Foods",
      website: null,
      industry: null,
      notes: null,
    });
    expect(contactSchema.parse(contact)).toEqual({ ...contact, email: null, phone: null, job_title: null });
    expect(dealSchema.parse(deal)).toEqual({
      name: "Dock cameras",
      value_cents: 1_960_000,
      stage: "New",
      probability: 10,
      close_date: "2027-01-06",
      organization_id: null,
      main_contact_id: null,
    });
    expect(activitySchema.parse(activity)).toMatchObject({
      description: "Called Maya.",
      follow_up_date: null,
      done: false,
    });
  });

  it.each([
    ["organization", organizationSchema, organization],
    ["contact", contactSchema, contact],
    ["deal", dealSchema, deal],
  ] as const)("needs a name for a new %s, up to 200 characters, without the spaces around it", (_, schema, valid) => {
    expect(problems(schema, { ...valid, name: "" })).toEqual({ name: "Enter a name." });
    expect(problems(schema, { ...valid, name: "   " })).toEqual({ name: "Enter a name." });
    expect(problems(schema, { ...valid, name: "x".repeat(201) })).toEqual({ name: SHORT });
    expect(schema.parse({ ...valid, name: `  ${"x".repeat(200)} ` }).name).toBe("x".repeat(200));
  });

  it.each([
    ["website", organizationSchema, organization, 200, SHORT],
    ["industry", organizationSchema, organization, 200, SHORT],
    ["notes", organizationSchema, organization, 5000, LONG],
    ["phone", contactSchema, contact, 200, SHORT],
    ["job_title", contactSchema, contact, 200, SHORT],
    ["description", activitySchema, activity, 5000, LONG],
  ] as const)("limits %s", (field, schema, valid, limit, message) => {
    expect(problems(schema, { ...valid, [field]: "x".repeat(limit) })).toEqual({});
    expect(problems(schema, { ...valid, [field]: "x".repeat(limit + 1) })).toEqual({ [field]: message });
  });
});

describe("contact", () => {
  const email = "Enter an email address, such as name@example.com.";
  it.each(["maya@example.com", "m.chen+crm@mail.example.co.uk"])("accepts the email %s", (typed) => {
    expect(problems(contactSchema, { ...contact, email: typed })).toEqual({});
  });
  it.each([
    "maya",
    "maya@",
    "@example.com",
    "maya@example",
    "maya@example.",
    "maya@.com",
    "a b@example.com",
    "a@b@example.com",
  ])("refuses the email %s", (typed) => {
    expect(problems(contactSchema, { ...contact, email: typed })).toEqual({ email });
  });
});

describe("deal", () => {
  it.each([
    ["", "Enter an amount, such as 12,500 or 12,500.50."],
    ["lots", "Enter an amount, such as 12,500 or 12,500.50."],
    ["-1", "Enter a value of $0 or more."],
    ["1,000,000,000.01", "Enter a value of $1,000,000,000 or less."],
  ])("refuses the value %j", (value, message) => {
    expect(problems(dealSchema, { ...deal, value })).toEqual({ value: message });
  });
  it.each([
    ["0", 0],
    ["12500.5", 1_250_050],
    ["1,000,000,000", 100_000_000_000],
  ])("accepts the value %s", (value, cents) => {
    expect(dealSchema.parse({ ...deal, value }).value_cents).toBe(cents);
  });

  it.each(["", "-1", "101", "12.5", "ten"])("refuses the probability %j", (probability) => {
    expect(problems(dealSchema, { ...deal, probability })).toEqual({
      probability: "Enter a whole number from 0 to 100.",
    });
  });
  it.each(["0", "100"])("accepts the probability %s", (probability) => {
    expect(dealSchema.parse({ ...deal, probability }).probability).toBe(Number(probability));
  });

  it("needs a close date, which can't be later than today for a closed deal (D7)", () => {
    const message = "A closed deal's close date can't be later than today.";
    expect(problems(dealSchema, { ...deal, close_date: "" })).toEqual({ close_date: "Enter a close date." });
    expect(problems(dealSchema, { ...deal, stage: "Won", close_date: "2026-12-29" })).toEqual({ close_date: message });
    expect(problems(dealSchema, { ...deal, stage: "Lost", close_date: "2026-12-29" })).toEqual({ close_date: message });
    expect(problems(dealSchema, { ...deal, stage: "Won", close_date: "2026-12-28" })).toEqual({});
  });

  it("shows every problem at once", () => {
    const typed = { ...deal, name: "", value: "x", stage: "Won", close_date: "2027-01-06" };
    expect(Object.keys(problems(dealSchema, typed)).sort()).toEqual(["close_date", "name", "value"]);
  });
});

describe("activity", () => {
  it("needs a description, and the date and time", () => {
    expect(problems(activitySchema, { ...activity, description: " " })).toEqual({
      description: "Enter a description.",
    });
    expect(problems(activitySchema, { ...activity, happened_at: "" })).toEqual({
      happened_at: "Enter the date and time it happened.",
    });
  });

  it("can be earlier, but not in the future (T1)", () => {
    const message = "This can't be in the future. Use the follow-up date for plans.";
    expect(problems(activitySchema, { ...activity, happened_at: "2026-12-28T10:00" })).toEqual({});
    expect(problems(activitySchema, { ...activity, happened_at: "2026-12-28T10:01" })).toEqual({
      happened_at: message,
    });
  });

  it("sends the time in UTC, and the follow-up as a plain date", () => {
    const saved = activitySchema.parse({ ...activity, follow_up_date: "2027-01-04" });
    expect(saved.happened_at).toBe(new Date(2026, 11, 28, 9, 30).toISOString());
    expect(saved.follow_up_date).toBe("2027-01-04");
  });
});
