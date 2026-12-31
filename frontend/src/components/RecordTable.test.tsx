import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import type { Contact, Organization } from "@/api/types";
import { ContactsPage } from "@/pages/ContactsPage";
import { DealsPage } from "@/pages/DealsPage";
import { OrganizationsPage } from "@/pages/OrganizationsPage";
import { show } from "@/test-app";
import { aDeal } from "@/test-data";

const organization = (id: number, name: string, changes: Partial<Organization> = {}): Organization => ({
  id,
  name,
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
  ...changes,
});
const contact = (id: number, name: string, changes: Partial<Contact> = {}): Contact => ({
  id,
  name,
  email: null,
  phone: null,
  job_title: null,
  status: "Lead",
  organization_id: null,
  organization_name: null,
  ...changes,
});

const ORGANIZATIONS = [
  organization(1, "harbor Foods", { industry: "Food", website: "https://harborfoods.example.com", contact_count: 10 }),
  organization(2, "Alder and Finch", { contact_count: 2, notes: "Prefers email" }),
  organization(3, "Kestrel Robotics", { industry: "Manufacturing", contact_count: 1 }),
  organization(4, "Éclair Bakery", { industry: "food and drink", contact_count: 2 }),
];

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

/** The names in the table, from the top. */
const names = () =>
  within(screen.getByRole("table"))
    .getAllByRole("link")
    .map((link) => link.textContent)
    .filter((text) => !text?.includes(".example.com"));
const sortBy = (heading: string) => user.click(screen.getByRole("button", { name: heading }));
const search = () => screen.getByRole<HTMLInputElement>("searchbox");

describe("sorting (L1)", () => {
  beforeEach(async () => {
    show(<OrganizationsPage />, "/organizations", { "GET /organizations": ORGANIZATIONS });
    await screen.findByRole("table");
  });

  it("starts with the name, ignoring upper and lower case and accents", () => {
    expect(names()).toEqual(["Alder and Finch", "Éclair Bakery", "harbor Foods", "Kestrel Robotics"]);
    expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe("ascending");
  });

  it("reverses on a second click, and starts upwards again in another column", async () => {
    await sortBy("Name");
    expect(names()).toEqual(["Kestrel Robotics", "harbor Foods", "Éclair Bakery", "Alder and Finch"]);
    expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe("descending");
    await sortBy("Contacts");
    expect(names()).toEqual(["Kestrel Robotics", "Alder and Finch", "Éclair Bakery", "harbor Foods"]);
    expect(screen.getByRole("columnheader", { name: "Name" }).hasAttribute("aria-sort")).toBe(false);
  });

  it("puts empty values last both ways", async () => {
    await sortBy("Industry");
    expect(names()).toEqual(["harbor Foods", "Éclair Bakery", "Kestrel Robotics", "Alder and Finch"]);
    await sortBy("Industry");
    expect(names()).toEqual(["Kestrel Robotics", "Éclair Bakery", "harbor Foods", "Alder and Finch"]);
  });
});

describe("deals", () => {
  const DEALS = [
    aDeal({ id: 1, name: "Won one", stage: "Won", close_date: "2026-12-01", value_cents: 900 }),
    aDeal({ id: 2, name: "New later", stage: "New", close_date: "2027-02-01", value_cents: 100_000 }),
    aDeal({ id: 3, name: "Lost one", stage: "Lost", close_date: "2026-11-01", value_cents: 20_000 }),
    aDeal({ id: 4, name: "Proposal", stage: "Proposal", close_date: "2027-01-01", value_cents: 3_000 }),
    aDeal({ id: 5, name: "New sooner", stage: "New", close_date: "2027-01-15", value_cents: 100_000 }),
    aDeal({ id: 6, name: "Negotiation", stage: "Negotiation", close_date: "2027-01-01", value_cents: 1 }),
    aDeal({ id: 7, name: "Qualified", stage: "Qualified", close_date: "2027-01-01", value_cents: 5_000 }),
  ];
  beforeEach(async () => {
    show(<DealsPage />, "/deals", { "GET /deals": DEALS });
    await screen.findByRole("table");
  });

  it("start in pipeline order, soonest close date first, and go back to it", async () => {
    const first = ["New sooner", "New later", "Qualified", "Proposal", "Negotiation", "Won one", "Lost one"];
    expect(names()).toEqual(first);
    await sortBy("Stage");
    expect(names()).toEqual(["Lost one", "Won one", "Negotiation", "Proposal", "Qualified", "New sooner", "New later"]);
    await sortBy("Stage");
    expect(names()).toEqual(first);
  });

  it("sort their values as numbers, and equal ones keep the first order", async () => {
    await sortBy("Value");
    expect(names()).toEqual(["Negotiation", "Won one", "Proposal", "Qualified", "Lost one", "New sooner", "New later"]);
  });
});

describe("searching (L2, L3)", () => {
  it("ignores upper and lower case, across the searched columns only", async () => {
    show(<OrganizationsPage />, "/organizations", { "GET /organizations": ORGANIZATIONS });
    await screen.findByRole("table");
    await user.type(search(), "FOOD");
    expect(names()).toEqual(["Éclair Bakery", "harbor Foods"]);
    await user.clear(search());
    await user.type(search(), "foods.example");
    expect(names()).toEqual(["harbor Foods"]);
    // Neither the notes, the counts nor the hidden part of the website
    for (const text of ["prefers", "10", "https"]) {
      await user.clear(search());
      await user.type(search(), text);
      expect(screen.queryByRole("table")).toBeNull();
    }
  });

  it("covers every column of a contact except the status, together with the filter (C1)", async () => {
    show(<ContactsPage />, "/contacts", {
      "GET /contacts": [
        contact(1, "Maya Chen", {
          job_title: "Buyer",
          organization_name: "Harbor Foods",
          email: "maya@example.com",
          phone: "555-0100",
          status: "Customer",
        }),
        contact(2, "Lead Belly", { status: "Qualified" }),
        contact(3, "Tom Reyes", { job_title: "Lead Buyer" }),
      ],
    });
    await screen.findByRole("table");
    for (const text of ["maya", "buyer", "HARBOR", "@example", "0100"]) {
      await user.clear(search());
      await user.type(search(), text);
      expect(names()).toContain("Maya Chen");
    }
    await user.clear(search());
    await user.type(search(), "customer");
    expect(screen.queryByRole("table")).toBeNull();

    await user.clear(search());
    await user.type(search(), "lead");
    expect(names()).toEqual(["Lead Belly", "Tom Reyes"]);
    const filters = within(screen.getByRole("group", { name: "Status" })).getAllByRole("button");
    expect(filters.map((button) => button.textContent)).toEqual(["All2", "Leads1", "Qualified1", "Customers0"]);
    await user.click(filters[2]);
    expect(names()).toEqual(["Lead Belly"]);
  });

  it("says when nothing matches, and Clear search brings everything back", async () => {
    const { router } = show(<OrganizationsPage />, "/organizations?sort=contacts", {
      "GET /organizations": ORGANIZATIONS,
    });
    await screen.findByRole("table");
    await user.type(search(), "zebra");
    expect(screen.getByText('No organizations match "zebra"')).toBeTruthy();
    expect(router.state.location.search).toBe("?sort=contacts&q=zebra");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(4);
    expect(search().value).toBe("");
    expect(router.state.location.search).toBe("?sort=contacts");
  });

  it("starts from the address (L5)", async () => {
    show(<OrganizationsPage />, "/organizations?q=food&sort=name&dir=desc", { "GET /organizations": ORGANIZATIONS });
    await screen.findByRole("table");
    expect(search().value).toBe("food");
    expect(names()).toEqual(["harbor Foods", "Éclair Bakery"]);
  });
});

describe("the address (L5)", () => {
  const CONTACTS = [
    contact(1, "Maya Chen", { organization_name: "Harbor Foods", status: "Customer" }),
    contact(2, "Hannah Price", { organization_name: "Harbor Foods" }),
    contact(3, "Tom Reyes"),
  ];
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const open = async (address: string) => {
    const { router } = show(<ContactsPage />, address, { "GET /contacts": CONTACTS });
    await screen.findByRole("table");
    return router;
  };
  /** One change straight after another, before the screen has been drawn again. */
  const atOnce = (...changes: (() => void)[]) => act(async () => changes.forEach((change) => change()));
  const type = (text: string) => fireEvent.change(search(), { target: { value: text } });

  it("keeps both of two quick changes", async () => {
    const router = await open("/contacts?status=Lead&q=harbor");
    expect(names()).toEqual(["Hannah Price"]);
    await atOnce(
      () => fireEvent.click(button(/^All/)),
      () => type(""),
    );
    expect(router.state.location.search).toBe("");
    expect(names()).toHaveLength(3);

    await atOnce(
      () => type("harbor"),
      () => fireEvent.click(button(/^Leads/)),
      () => fireEvent.click(button("Organization")),
    );
    expect(router.state.location.search).toBe("?q=harbor&status=Lead&sort=organization&dir=asc");
    expect(names()).toEqual(["Hannah Price"]);
  });

  it("reverses the sort for each of two quick clicks", async () => {
    await open("/contacts");
    await atOnce(
      () => fireEvent.click(button("Name")),
      () => fireEvent.click(button("Name")),
    );
    expect(names()).toEqual(["Hannah Price", "Maya Chen", "Tom Reyes"]);
  });

  it("goes back to the search, filter and sort it had before a link to the whole table", async () => {
    const router = await open("/contacts");
    await user.type(search(), "harbor");
    await user.click(button(/^Leads/));
    await act(() => router.navigate("/contacts"));
    expect(search().value).toBe("");
    expect(names()).toHaveLength(3);

    await act(() => router.navigate(-1));
    expect(search().value).toBe("harbor");
    expect(names()).toEqual(["Hannah Price"]);
    // The next change starts from there too
    await user.click(button(/^All/));
    expect(router.state.location.search).toBe("?q=harbor");
    expect(names()).toEqual(["Hannah Price", "Maya Chen"]);
  });
});
