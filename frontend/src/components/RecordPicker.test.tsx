import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Contact } from "@/api/types";
import { ContactForm } from "@/components/ContactForm";
import { DealForm } from "@/components/DealForm";
import { show } from "@/test-app";
import { aContact, anOrganization } from "@/test-data";

const ORGANIZATIONS = [
  anOrganization({ id: 1, name: "Tidewater Marine" }),
  anOrganization({ id: 2, name: "Harbor Foods" }),
  anOrganization({ id: 3, name: "Harbor Lights" }),
];

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

const picker = (label = "Organization") => screen.getByLabelText(label);
/** Opens the list from the keyboard, and returns what's in it. */
async function openList(label = "Organization") {
  picker(label).focus();
  await user.keyboard("{Enter}");
  return within(
    await screen.findByRole("dialog", { name: `Search ${label === "Organization" ? "organizations" : "contacts"}` }),
  );
}
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);

/** An organization's picker, in the form of a contact. */
async function showContactForm(organizations: unknown, contact: Contact = aContact()) {
  const shown = show(<ContactForm contact={contact} onClose={vi.fn()} />, "/contacts", {
    "GET /organizations": organizations,
    "PATCH /contacts/1": contact,
  });
  await screen.findByRole("dialog");
  return shown;
}
const save = () => user.click(screen.getByRole("button", { name: "Save" }));

describe("picking", () => {
  it("finds a record by part of its name, and sends the one that's picked", async () => {
    const { sent } = await showContactForm(ORGANIZATIONS);
    expect(picker().textContent).toBe("Tidewater Marine");
    const list = await openList();
    await list.findByRole("option", { name: "Harbor Foods" });
    expect(options()).toEqual(["No organization", "Tidewater Marine", "Harbor Foods", "Harbor Lights"]);
    await user.type(list.getByRole("combobox"), " HARBOR ");
    expect(options()).toEqual(["Harbor Foods", "Harbor Lights"]);
    await user.click(list.getByRole("option", { name: "Harbor Lights" }));

    expect(options()).toEqual([]);
    expect(picker().textContent).toBe("Harbor Lights");
    await save();
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ organization_id: 3 });
  });

  it("clears it with the first option", async () => {
    const { sent } = await showContactForm(ORGANIZATIONS);
    const list = await openList();
    await user.click(list.getByRole("option", { name: "No organization" }));
    expect(picker().textContent).toBe("No organization");
    await save();
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ organization_id: null });
  });

  it("says when nothing matches, and starts with an empty search the next time", async () => {
    await showContactForm(ORGANIZATIONS);
    const list = await openList();
    await user.type(list.getByRole("combobox"), "zebra");
    expect(list.getByText('Nothing matches "zebra"')).toBeTruthy();
    expect(options()).toEqual([]);
    await user.keyboard("{Escape}");
    await openList();
    await waitFor(() => expect(options()).toHaveLength(4));
  });

  it("shows the first 100, says how many others there are, and finds those too", async () => {
    const many = Array.from({ length: 130 }, (_, index) =>
      anOrganization({ id: index + 1, name: `Shop ${index + 1}` }),
    );
    await showContactForm(many);
    const list = await openList();
    expect(await list.findByText("Search to see the other 30")).toBeTruthy();
    expect(options()).toHaveLength(101);
    await user.type(list.getByRole("combobox"), "shop 130");
    expect(options()).toEqual(["Shop 130"]);
    expect(list.queryByText(/^Search to see/)).toBeNull();
  });

  it("finds a contact by the name of their organization too", async () => {
    show(<DealForm onClose={vi.fn()} />, "/deals", {
      "GET /contacts": [
        aContact(),
        aContact({ id: 2, name: "Maya Chen", organization_name: "Harbor Foods" }),
        aContact({ id: 3, name: "Tom Reyes", organization_id: null, organization_name: null }),
      ],
    });
    await screen.findByRole("dialog");
    const list = await openList("Main contact");
    await list.findByRole("option", { name: /Maya Chen/ });
    await user.type(list.getByRole("combobox"), "harbor f");
    expect(options()).toEqual(["Maya ChenHarbor Foods"]);
    await user.click(list.getByRole("option"));
    expect(picker("Main contact").textContent).toBe("Maya Chen");
  });
});

describe("without a list", () => {
  it("says when there's nothing to pick from yet", async () => {
    await showContactForm([], aContact({ organization_id: null, organization_name: null }));
    expect(picker().textContent).toBe("No organization");
    const list = await openList();
    expect(await list.findByText("No organizations yet")).toBeTruthy();
    expect(options()).toEqual(["No organization"]);
  });

  it("says when it can't be loaded, keeps what's picked, and loads it on Try again (A5)", async () => {
    const answer: { status: number; body: unknown } = { status: 502, body: null };
    await showContactForm(answer);
    const list = await openList();
    expect((await list.findByRole("alert")).textContent).toContain("Accountable can't be reached.");
    expect(list.queryByText("No organizations yet")).toBeNull();
    expect(picker().textContent).toBe("Tidewater Marine");

    Object.assign(answer, { status: 200, body: ORGANIZATIONS });
    await user.click(list.getByRole("button", { name: "Try again" }));
    expect(await list.findByRole("option", { name: "Harbor Foods" })).toBeTruthy();
    expect(list.queryByRole("alert")).toBeNull();
  });
});
