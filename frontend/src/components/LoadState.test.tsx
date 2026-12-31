import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { ContactPage } from "@/pages/ContactPage";
import { DealPage } from "@/pages/DealPage";
import { DealsPage } from "@/pages/DealsPage";
import { OrganizationPage } from "@/pages/OrganizationPage";
import { show } from "@/test-app";
import { aContact, aDeal, anActivity } from "@/test-data";

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";
/** What the browser gets when the backend isn't running: an answer that didn't come from it. */
const noBackend = { status: 502, body: null as unknown };
const greta = { ...aContact(), deals: [], timeline: [], activity_count: 0 };

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

const open = (address: string, answers: Record<string, unknown>) =>
  show(
    <Routes>
      <Route path="/organizations/:id" element={<OrganizationPage />} />
      <Route path="/contacts/:id" element={<ContactPage />} />
      <Route path="/deals" element={<DealsPage />} />
      <Route path="/deals/:id" element={<DealPage />} />
    </Routes>,
    address,
    answers,
  );
const press = (name: string) => user.click(screen.getByRole("button", { name }));

it.each([
  ["organization", "/organizations"],
  ["contact", "/contacts"],
  ["deal", "/deals"],
])("says the %s doesn't exist, with a link back to the list (A7)", async (kind, list) => {
  open(`${list}/99`, { [`GET ${list}/99`]: { status: 404, body: { message: "Not found" } } });
  expect(await screen.findByRole("heading", { name: `We couldn't find that ${kind}` })).toBeTruthy();
  expect(screen.getByRole("link", { name: `Back to ${list.slice(1)}` }).getAttribute("href")).toBe(list);
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

describe("when the backend can't be reached (A5)", () => {
  it("says so in place of the page, and Try again loads it", async () => {
    const answer = { ...noBackend };
    open("/deals", { "GET /deals": answer });
    expect((await screen.findByRole("alert")).textContent).toContain(UNREACHABLE);
    expect(screen.queryByRole("heading", { name: "Deals" })).toBeNull();

    Object.assign(answer, { status: 200, body: [aDeal()] });
    await press("Try again");
    expect(await screen.findByRole("link", { name: "Dock cameras" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps what's already on the screen, with a note that it may be out of date", async () => {
    const answer: { status: number; body: unknown } = { status: 200, body: greta };
    open("/contacts/1", { "GET /contacts/1": answer, "POST /activities": anActivity() });
    await user.type(await screen.findByLabelText("Description"), "Greta wants a second quote.");
    Object.assign(answer, noBackend);
    await press("Log note");
    expect((await screen.findByRole("alert")).textContent).toContain(`${UNREACHABLE} What you see may be out of date.`);
    expect(screen.getByRole("heading", { level: 1, name: "Greta Olsen" })).toBeTruthy();

    Object.assign(answer, { status: 200, body: { ...greta, name: "Greta Berg" } });
    await press("Try again");
    expect(await screen.findByRole("heading", { level: 1, name: "Greta Berg" })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});
