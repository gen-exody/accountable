import { cell, deleteDialog, dialog, expect, heading, message, names, rows, test } from "./fixtures";

// Not "**/api/**", which is also where the frontend's own code for calling the backend is
const toBackend = (url: URL) => url.pathname.startsWith("/api/");

test("the five sections are in order, with the current one marked (A1)", async ({ page }) => {
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Sections" }).getByRole("link");
  await expect(links).toHaveText(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline", "Dashboard"]) {
    await links.filter({ hasText: name }).click();
    await expect(links.and(page.locator("[aria-current=page]"))).toHaveText([name]);
  }
});

test("refresh and Back work on a table with a search and a sort, and on a record (A2, L5)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Contacts" }).click();
  await page.getByRole("searchbox").fill("manager");
  await page.getByRole("button", { name: "Customers" }).click();
  await page.getByRole("button", { name: "Name" }).click();
  await expect.poll(() => names(page)).toEqual(["Sam Okafor", "Luis Ortega", "Kara Novak", "Greta Olsen"]);
  const found = await names(page);

  await page.reload();
  await expect.poll(() => names(page)).toEqual(found);
  await expect(page.getByRole("searchbox")).toHaveValue("manager");
  await expect(page.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "descending");
  await expect(page.getByRole("button", { name: "Customers" })).toHaveAttribute("aria-pressed", "true");

  await cell(page, "Luis Ortega", 1).click();
  await expect(heading(page, "Luis Ortega")).toBeVisible();
  await page.reload();
  await expect(heading(page, "Luis Ortega")).toBeVisible();
  await expect(page).toHaveTitle("Luis Ortega | Accountable");
  await page.goBack();
  await expect.poll(() => names(page)).toEqual(found);
  await expect(page.getByRole("searchbox")).toHaveValue("manager");

  // Typing a search added nothing to the browser's history, so one more Back leaves the table
  await page.goBack();
  await expect(page).toHaveURL(/:\d+\/$/);
});

test("the section's link clears the search, and Back brings it back (L5)", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("searchbox").fill("greta");
  await expect(page).toHaveURL(/q=greta/);
  await expect(rows(page)).toHaveCount(2);
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await expect(rows(page)).toHaveCount(45);
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.goBack();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByRole("searchbox")).toHaveValue("greta");
});

test("an unknown record says so and links back to its list (A7)", async ({ page, expectLogged }) => {
  expectLogged(/404/);
  for (const [address, kind] of [
    ["/organizations/999", "organization"],
    ["/contacts/abc", "contact"],
    ["/deals/0", "deal"],
  ]) {
    await page.goto(address);
    await expect(heading(page, `We couldn't find that ${kind}`)).toBeVisible();
    await page.getByRole("link", { name: `Back to ${kind}s` }).click();
    await expect(heading(page, `${kind[0].toUpperCase()}${kind.slice(1)}s`)).toBeVisible();
  }
  await page.goto("/nothing/here");
  await expect(heading(page, "We couldn't find that page")).toBeVisible();
});

test("with the backend unreachable, Try again appears and works (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  await page.route(toBackend, (route) => route.abort());
  await page.goto("/contacts");
  await expect(page.getByRole("alert")).toContainText("Accountable can't be reached.");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  // The answer when only the backend has stopped, and the page's own server is still running
  await page.unroute(toBackend);
  await page.route(toBackend, (route) => route.fulfill({ status: 502, body: "" }));
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toContainText("Accountable can't be reached.");

  await page.unroute(toBackend);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(rows(page)).toHaveCount(40);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("Try again on the pipeline loads the stages as well as the deals (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  const columns = page.getByRole("main").getByRole("region");
  await page.route(toBackend, (route) => route.fulfill({ status: 502, body: "" }));
  await page.goto("/pipeline");
  await expect(page.getByRole("alert")).toContainText("Accountable can't be reached.");
  await page.unroute(toBackend);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(columns).toHaveCount(6);
  await expect(page.getByRole("alert")).toHaveCount(0);

  // The same when only the stages can't be loaded
  await page.route("**/api/stages", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Accountable can't be reached.");
  await page.unroute("**/api/stages");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(columns).toHaveCount(6);
});

test("a deal's form that can't load says so, and Try again opens it (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  for (const { address, button, title } of [
    { address: "/deals", button: "Add deal", title: "Add deal" },
    { address: "/deals/1", button: "Edit", title: "Edit deal" },
  ]) {
    await page.goto(address);
    await expect(page.getByRole("button", { name: button, exact: true })).toBeVisible();
    await page.route(toBackend, (route) => route.fulfill({ status: 502, body: "" }));
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(dialog(page).getByRole("heading", { name: title })).toBeVisible();
    await expect(dialog(page).getByRole("alert")).toContainText("Accountable can't be reached.");
    await dialog(page).getByRole("button", { name: "Try again" }).click();
    await expect(dialog(page).getByRole("alert")).toBeVisible();

    await page.unroute(toBackend);
    await dialog(page).getByRole("button", { name: "Try again" }).click();
    await expect(dialog(page).getByLabel("Name")).toBeVisible();
    await expect(dialog(page).getByRole("alert")).toHaveCount(0);
    await dialog(page).getByRole("button", { name: "Cancel" }).click();
    await expect(dialog(page)).toHaveCount(0);
  }
});

test("a list to pick from that can't load says so, and Try again loads it (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  await page.route("**/api/organizations", (route) => route.abort());
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  await dialog(page).getByRole("combobox", { name: "Organization" }).click();
  const list = page.getByRole("dialog", { name: "Search organizations" });
  await expect(list.getByRole("alert")).toContainText("Accountable can't be reached.");
  await expect(list.getByText("Nothing matches")).toHaveCount(0);
  await page.unroute("**/api/organizations");
  await list.getByRole("button", { name: "Try again" }).press("Enter");
  await list.getByRole("option", { name: "Harbor Foods" }).click();
  await expect(dialog(page).getByRole("combobox", { name: "Organization" })).toHaveText("Harbor Foods");
});

test("a delete that can't load its numbers says so, and Try again loads them (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  await page.route("**/api/contacts/*", (route) => route.abort());
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Delete Helen Park" }).click();
  await expect(deleteDialog(page).getByRole("alert")).toContainText("Accountable can't be reached.");
  await page.unroute("**/api/contacts/*");
  await deleteDialog(page).getByRole("button", { name: "Try again" }).press("Enter");
  await expect(deleteDialog(page)).toHaveAccessibleDescription("1 activity will be deleted too.");
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(message(page, "Helen Park deleted")).toBeVisible();
});

test("a save that can't reach the backend keeps the form open with what was typed (A3, A5)", async ({
  page,
  expectLogged,
}) => {
  expectLogged(/Failed to load resource/);
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Cedar Point Optics");
  await page.route("**/api/organizations", (route) => route.abort());
  await dialog.getByRole("button", { name: "Add organization" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Accountable can't be reached.");
  await expect(dialog.getByLabel("Name")).toHaveValue("Cedar Point Optics");
  await page.unroute("**/api/organizations");
  await dialog.getByRole("button", { name: "Add organization" }).click();
  await expect(dialog).toBeHidden();
  await expect(rows(page)).toHaveCount(16);
});
