/** The checks in the forms, for quick feedback. The backend checks everything again, with the same messages. */
import { z } from "zod";
import type { ActivityType, ContactStatus, StageName } from "@/api/types";
import { parseDollars, today } from "@/lib/format";
import { isOpen } from "@/lib/stages";

const SHORT_TEXT = 200;
const LONG_TEXT = 5_000;
const HIGHEST_VALUE_CENTS = 100_000_000_000;

const upTo = (limit: number) =>
  z
    .string()
    .trim()
    .max(limit, `Keep this to ${limit.toLocaleString("en-US")} characters or fewer.`);
const required = (limit: number, message: string) => upTo(limit).min(1, message);
/** An empty field is saved as nothing at all. */
const optional = (limit: number) => upTo(limit).transform((text) => text || null);

const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;
const link = z.number().nullable();

export const organizationSchema = z.object({
  name: required(SHORT_TEXT, "Enter a name."),
  website: optional(SHORT_TEXT),
  industry: optional(SHORT_TEXT),
  notes: optional(LONG_TEXT),
});

export const contactSchema = z.object({
  name: required(SHORT_TEXT, "Enter a name."),
  email: upTo(SHORT_TEXT)
    .refine((email) => !email || EMAIL.test(email), "Enter an email address, such as name@example.com.")
    .transform((email) => email || null),
  phone: optional(SHORT_TEXT),
  job_title: optional(SHORT_TEXT),
  status: z.custom<ContactStatus>(),
  organization_id: link,
});

const dollars = z.string().transform((typed, context) => {
  const cents = parseDollars(typed);
  const problem = (message: string) => {
    context.addIssue({ code: "custom", message });
    return z.NEVER;
  };
  if (typed.trim().startsWith("-")) return problem("Enter a value of $0 or more.");
  if (cents === null) return problem("Enter an amount, such as 12,500 or 12,500.50.");
  if (cents > HIGHEST_VALUE_CENTS) return problem("Enter a value of $1,000,000,000 or less.");
  return cents;
});

export const dealSchema = z
  .object({
    name: required(SHORT_TEXT, "Enter a name."),
    value: dollars,
    stage: z.custom<StageName>(),
    probability: z
      .string()
      .trim()
      .regex(/^(\d{1,2}|100)$/, "Enter a whole number from 0 to 100.")
      .transform(Number),
    close_date: z.string().min(1, "Enter a close date."),
    organization_id: link,
    main_contact_id: link,
  })
  .refine(({ stage, close_date }) => isOpen(stage) || close_date <= today(), {
    path: ["close_date"],
    message: "A closed deal's close date can't be later than today.",
    // Shown together with the other fields' problems, not only once those are solved
    when: ({ value }) => z.object({ stage: z.string(), close_date: z.string().min(1) }).safeParse(value).success,
  })
  .transform(({ value, ...rest }) => ({ ...rest, value_cents: value }));

export const activitySchema = z.object({
  type: z.custom<ActivityType>(),
  description: required(LONG_TEXT, "Enter a description."),
  happened_at: z
    .string()
    .min(1, "Enter the date and time it happened.")
    .refine(
      (typed) => !typed || new Date(typed) <= new Date(),
      "This can't be in the future. Use the follow-up date for plans.",
    )
    .transform((typed) => (typed ? new Date(typed).toISOString() : typed)),
  follow_up_date: z.string().transform((date) => date || null),
  done: z.boolean(),
});
