import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import type { OrganizationDetail } from "@/api/types";
import { AppShell } from "@/components/AppShell";
import { OrganizationPage } from "@/pages/OrganizationPage";
import { OrganizationsPage } from "@/pages/OrganizationsPage";
import { show } from "@/test-app";
import { aContact, aDeal, anOrganization } from "@/test-data";

const tidewater = (changes: Partial<OrganizationDetail> = {}): OrganizationDetail => ({
  ...anOrganization({ notes: "Prefers email" }),
  contacts: [],
  deals: [],
  ...changes,
});

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

async function open(answers: Record<string, unknown>) {
  const shown = show(
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/organizations" element={<OrganizationsPage />} />
        <Route path="/organizations/:id" element={<OrganizationPage />} />
      </Route>
    </Routes>,
    "/organizations/1",
    answers,
  );
  await screen.findByRole("heading", { level: 1, name: "Tidewater Marine" });
  return shown;
}

const panel = (name: string) => within(screen.getByRole("region", { name }));
const rows = (name: string) =>
  panel(name)
    .getAllByRole("listitem")
    .map((row) => row.textContent);
const press = (name: string) => user.click(screen.getByRole("button", { name }));

describe("what's on the page (O1)", () => {
  it("has its details, with a website that opens in a new tab (O2)", async () => {
    await open({ "GET /organizations/1": tidewater() });
    expect(document.title).toBe("Tidewater Marine | Accountable");
    expect(screen.getByText("Shipping")).toBeTruthy();
    expect(screen.getByText("Prefers email")).toBeTruthy();
    const website = screen.getByRole("link", { name: "tidewatermarine.example.com (opens in a new tab)" });
    expect(website.getAttribute("href")).toBe("https://tidewatermarine.example.com");
    expect(website.getAttribute("target")).toBe("_blank");
  });

  it("links to its contacts, with their job title and status, and to its deals", async () => {
    await open({
      "GET /organizations/1": tidewater({
        contacts: [aContact(), aContact({ id: 2, name: "Walt Hensley", job_title: null, status: "Customer" })],
        deals: [aDeal({ id: 7 }), aDeal({ id: 5, name: "Night lights", close_date: "2026-12-20", is_late: true })],
      }),
    });
    expect(rows("Contacts")).toEqual(["Greta OlsenHarbor managerLead", "Walt HensleyCustomer"]);
    expect(rows("Deals")).toEqual(["Night lightsNew$19,600LateDec 20, 2026", "Dock camerasNew$19,600Jan 6, 2027"]);
    const address = (section: string, name: string) => panel(section).getByRole("link", { name }).getAttribute("href");
    expect(address("Contacts", "Walt Hensley")).toBe("/contacts/2");
    expect(address("Deals", "Dock cameras")).toBe("/deals/7");
  });

  it("says what's missing for an organization with only a name", async () => {
    await open({ "GET /organizations/1": tidewater({ website: null, industry: null, notes: null }) });
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual(["None", "None", "None"]);
    expect(panel("Contacts").getByText("No contacts at this organization yet.")).toBeTruthy();
    expect(panel("Deals").getByText("No deals with this organization yet.")).toBeTruthy();
  });
});

it("shows an edit everywhere on the page once it's saved, with a short message (A4)", async () => {
  const page = { status: 200, body: tidewater() };
  const { sent } = await open({
    "GET /organizations/1": page,
    "PATCH /organizations/1": anOrganization({ industry: "Fishing" }),
  });
  await press("Edit");
  const dialog = within(await screen.findByRole("dialog", { name: "Edit organization" }));
  await user.clear(dialog.getByLabelText("Industry"));
  await user.type(dialog.getByLabelText("Industry"), "Fishing");
  page.body = tidewater({ industry: "Fishing" });
  await user.click(dialog.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Tidewater Marine saved")).toBeTruthy();
  expect(await screen.findByText("Fishing")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(sent).toEqual([{ method: "PATCH", path: "/organizations/1", body: { industry: "Fishing" } }]);
});

it("says what stays before deleting, then goes back to the list (X1)", async () => {
  const { sent, router } = await open({
    "GET /organizations/1": tidewater({
      contacts: [aContact(), aContact({ id: 2 }), aContact({ id: 3 })],
      deals: [aDeal(), aDeal({ id: 2 })],
    }),
    "DELETE /organizations/1": { status: 204, body: undefined },
  });
  await press("Delete");
  const dialog = within(await screen.findByRole("alertdialog", { name: "Delete Tidewater Marine?" }));
  expect(dialog.getByText("Its 3 contacts and 2 deals stay, with no organization.")).toBeTruthy();

  await user.click(dialog.getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("Tidewater Marine deleted")).toBeTruthy();
  expect(await screen.findByRole("heading", { level: 1, name: "Organizations" })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/organizations");
  expect(sent).toEqual([{ method: "DELETE", path: "/organizations/1", body: undefined }]);
});
