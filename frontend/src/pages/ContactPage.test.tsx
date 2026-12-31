import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContactDetail } from "@/api/types";
import { AppShell } from "@/components/AppShell";
import { ContactPage } from "@/pages/ContactPage";
import { ContactsPage } from "@/pages/ContactsPage";
import { show } from "@/test-app";
import { aContact, aDeal, anActivity } from "@/test-data";

const greta = (changes: Partial<ContactDetail> = {}): ContactDetail => ({
  ...aContact(),
  deals: [],
  timeline: [],
  activity_count: 0,
  ...changes,
});

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

async function open(answers: Record<string, unknown>) {
  const shown = show(
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/contacts/:id" element={<ContactPage />} />
      </Route>
    </Routes>,
    "/contacts/1",
    answers,
  );
  await screen.findByRole("heading", { level: 1, name: "Greta Olsen" });
  return shown;
}

const panel = (name: string) => within(screen.getByRole("region", { name }));
const press = (name: string) => user.click(screen.getByRole("button", { name }));

describe("what's on the page (C2)", () => {
  it("has their details, with links for the email address and the phone number", async () => {
    await open({ "GET /contacts/1": greta({ phone: "+1 (206) 555-0110" }) });
    expect(document.title).toBe("Greta Olsen | Accountable");
    expect(screen.getByText("Lead")).toBeTruthy();
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
      "Harbor manager",
      "greta.olsen@example.com",
      "+1 (206) 555-0110",
    ]);
    const address = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect(address("greta.olsen@example.com")).toBe("mailto:greta.olsen@example.com");
    expect(address("+1 (206) 555-0110")).toBe("tel:+12065550110");
  });

  it("links to their organization and to their deals, in pipeline order", async () => {
    await open({
      "GET /contacts/1": greta({
        deals: [
          aDeal({ id: 5, name: "Night lights", stage: "Won", value_cents: 250_050, close_date: "2026-12-01" }),
          aDeal({ id: 7, stage: "Proposal", close_date: "2026-12-20", is_late: true }),
        ],
      }),
    });
    expect(panel("Organization").getByRole("link", { name: "Tidewater Marine" }).getAttribute("href")).toBe(
      "/organizations/1",
    );
    const deals = panel("Deals");
    expect(deals.getAllByRole("listitem").map((deal) => deal.textContent)).toEqual([
      "Dock camerasProposal$19,600LateDec 20, 2026",
      "Night lightsWon$2,500.50Dec 1, 2026",
    ]);
    expect(deals.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/deals/7", "/deals/5"]);
  });

  it("names the deal in the timeline's entries (T3)", async () => {
    await open({ "GET /contacts/1": greta({ timeline: [anActivity()] }) });
    expect(panel("Timeline").getByRole("link", { name: "Dock cameras" }).getAttribute("href")).toBe("/deals/1");
  });

  it("says what's missing for a contact with only a name", async () => {
    await open({
      "GET /contacts/1": greta({
        email: null,
        phone: null,
        job_title: null,
        organization_id: null,
        organization_name: null,
      }),
    });
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual(["None", "None", "None"]);
    expect(panel("Organization").getByText("No organization.")).toBeTruthy();
    expect(panel("Deals").getByText("Not the main contact on any deals yet.")).toBeTruthy();
  });
});

it("shows an edit everywhere on the page once it's saved, with a short message (A4)", async () => {
  const page = { status: 200, body: greta() };
  const { sent } = await open({ "GET /contacts/1": page, "PATCH /contacts/1": aContact({ name: "Greta Berg" }) });
  await press("Edit");
  const dialog = within(await screen.findByRole("dialog", { name: "Edit contact" }));
  await user.clear(dialog.getByLabelText("Name"));
  await user.type(dialog.getByLabelText("Name"), "Greta Berg");
  page.body = greta({ name: "Greta Berg" });
  await user.click(dialog.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Greta Berg saved")).toBeTruthy();
  expect(await screen.findByRole("heading", { level: 1, name: "Greta Berg" })).toBeTruthy();
  expect(document.title).toBe("Greta Berg | Accountable");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(sent).toEqual([{ method: "PATCH", path: "/contacts/1", body: { name: "Greta Berg" } }]);
});

it("says what goes and what stays before deleting, then goes back to the list (X2)", async () => {
  const { sent, router } = await open({
    "GET /contacts/1": greta({ activity_count: 5, deals: [aDeal(), aDeal({ id: 2 })] }),
    "DELETE /contacts/1": { status: 204, body: undefined },
  });
  await press("Delete");
  const dialog = within(await screen.findByRole("alertdialog", { name: "Delete Greta Olsen?" }));
  expect(dialog.getByText("5 activities will be deleted too. 2 deals stay, with no main contact.")).toBeTruthy();
  expect(sent).toEqual([]);

  await user.click(dialog.getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Greta Olsen deleted")).toBeTruthy();
  expect(await screen.findByRole("heading", { level: 1, name: "Contacts" })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/contacts");
  expect(sent).toEqual([{ method: "DELETE", path: "/contacts/1", body: undefined }]);
});

describe("logging an activity (T1)", () => {
  it("adds it to this contact and shows it in the timeline (A4)", async () => {
    const page = { status: 200, body: greta() };
    const { sent } = await open({ "GET /contacts/1": page, "POST /activities": anActivity({ type: "Note" }) });
    await user.type(screen.getByLabelText("Description"), "Greta wants a second quote.");
    page.body = greta({ timeline: [anActivity({ type: "Note", deal: null })] });
    await press("Log note");

    expect(await screen.findByText("Note logged")).toBeTruthy();
    const entry = await panel("Timeline").findByRole("listitem");
    expect(entry.textContent).toContain("Note: Greta wants a second quote.");
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toMatchObject({ contact_id: 1 });
  });

  it("doesn't keep what was typed for one contact when another one opens", async () => {
    const { router } = await open({
      "GET /contacts/1": greta(),
      "GET /contacts/2": greta({ id: 2, name: "Walt Hensley" }),
    });
    const goTo = async (address: string, name: string) => {
      await act(() => router.navigate(address));
      await screen.findByRole("heading", { level: 1, name });
    };
    // Walt's page has been open before, so it's there at once
    await goTo("/contacts/2", "Walt Hensley");
    await goTo("/contacts/1", "Greta Olsen");
    await user.type(screen.getByLabelText("Description"), "Only about Greta");
    await goTo("/contacts/2", "Walt Hensley");
    expect(screen.getByLabelText<HTMLTextAreaElement>("Description").value).toBe("");
  });
});
