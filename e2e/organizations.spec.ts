import { cell, deleteDialog, dialog, expect, heading, message, names, row, rows, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/organizations");
  await expect(rows(page)).toHaveCount(15);
});

test("add with only a name, then edit, and both are still there after a refresh (A3, A4, O2)", async ({ page }) => {
  await page.getByRole("button", { name: "Add organization" }).click();
  await dialog(page).getByLabel("Name").fill("Cedar Point Optics");
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(message(page, "Cedar Point Optics added")).toBeVisible();
  await expect(dialog(page)).toBeHidden();
  await expect(rows(page)).toHaveCount(16);
  await page.reload();
  await expect(row(page, "Cedar Point Optics").locator("td")).toHaveText(["Cedar Point Optics", "", "", "0", "0", ""]);

  await page.getByRole("button", { name: "Edit Cedar Point Optics" }).click();
  await expect(dialog(page).getByLabel("Name")).toBeFocused();
  await dialog(page).getByLabel("Website").fill("cedarpoint.example.com");
  await dialog(page).getByLabel("Industry").fill("Healthcare");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Cedar Point Optics saved")).toBeVisible();
  await page.reload();
  await expect(cell(page, "Cedar Point Optics", 1)).toHaveText("Healthcare");
  const website = page.getByRole("link", { name: "cedarpoint.example.com" });
  await expect(website).toHaveAttribute("href", "https://cedarpoint.example.com");
  await expect(website).toHaveAttribute("target", "_blank");
});

test("a website that isn't one is refused beside its field, and nothing typed is lost (A3, O2)", async ({
  page,
  expectLogged,
}) => {
  expectLogged(/422/);
  await page.getByRole("button", { name: "Add organization" }).click();
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(dialog(page).getByText("Enter a name.")).toBeVisible();
  await dialog(page).getByLabel("Name").fill("Cedar Point Optics");
  await expect(dialog(page).getByText("Enter a name.")).toBeHidden();

  const website = dialog(page).getByLabel("Website");
  await website.fill("javascript:alert(1)");
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(website).toHaveAttribute("aria-invalid", "true");
  await expect(website).toHaveAccessibleDescription(/web address/);
  await expect(website).toHaveValue("javascript:alert(1)");
  await expect(dialog(page).getByLabel("Name")).toHaveValue("Cedar Point Optics");
});

test("search and sort (L1, L2, L3)", async ({ page }) => {
  await expect.poll(async () => (await names(page)).slice(0, 2)).toEqual(["Alder and Finch", "Brightwater Hotels"]);
  await page.getByRole("button", { name: "Name" }).click();
  await expect.poll(async () => (await names(page)).slice(0, 2)).toEqual(["Tidewater Marine", "Summit Outfitters"]);
  await page.getByRole("button", { name: "Open deals" }).click();
  await expect(rows(page).locator("td:nth-child(5)")).toHaveText([..."111111111111222"]);

  await page.getByRole("searchbox").fill("FOOD");
  await expect(rows(page)).toHaveCount(2);
  await page.getByRole("searchbox").fill("zebra");
  await expect(page.getByText('No organizations match "zebra"')).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(rows(page)).toHaveCount(15);
});

test("clicking anywhere on a row opens its page, with links to its contacts and deals (L4, O1)", async ({ page }) => {
  await cell(page, "Harbor Foods", 1).click();
  await expect(page).toHaveURL(/\/organizations\/1$/);
  await expect(heading(page, "Harbor Foods")).toBeVisible();
  await expect(page).toHaveTitle("Harbor Foods | Accountable");
  await expect(page.getByText("Food distribution")).toBeVisible();
  await expect(page.getByRole("link", { name: "harborfoods.example.com" })).toHaveAttribute(
    "href",
    "https://harborfoods.example.com",
  );
  const contacts = page.getByRole("region", { name: "Contacts" });
  const deals = page.getByRole("region", { name: "Deals" });
  await expect(contacts.getByRole("link")).toHaveText(["Hannah Price", "Luis Ortega", "Maya Chen"]);
  await expect(deals.getByRole("link")).toHaveText([
    "Support contract renewal",
    "Cold store sensors",
    "Warehouse Wi-Fi",
  ]);

  await contacts.getByRole("link", { name: "Maya Chen" }).click();
  await expect(heading(page, "Maya Chen")).toBeVisible();
  await page.getByRole("region", { name: "Organization" }).getByRole("link", { name: "Harbor Foods" }).click();
  await expect(heading(page, "Harbor Foods")).toBeVisible();
  await deals.getByRole("link", { name: "Warehouse Wi-Fi" }).click();
  await expect(heading(page, "Warehouse Wi-Fi")).toBeVisible();
});

test("edit and delete from its own page (A3, A4, X1)", async ({ page }) => {
  await row(page, "Quarry Road Brewing").getByRole("link", { name: "Quarry Road Brewing" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await dialog(page).getByLabel("Notes").fill("New taproom opens in May.");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Quarry Road Brewing saved")).toBeVisible();
  await expect(page.getByText("New taproom opens in May.")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(message(page, "Quarry Road Brewing deleted")).toBeVisible();
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(rows(page)).toHaveCount(14);
});

test("delete asks first with real numbers, and the contacts and deals stay (X1)", async ({ page }) => {
  await page.getByRole("button", { name: "Delete Harbor Foods" }).click();
  await expect(deleteDialog(page).getByRole("heading")).toHaveText("Delete Harbor Foods?");
  await expect(deleteDialog(page)).toHaveAccessibleDescription(
    "Its 3 contacts and 3 deals stay, with no organization.",
  );
  await deleteDialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(rows(page)).toHaveCount(15);

  await page.getByRole("button", { name: "Delete Harbor Foods" }).click();
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(message(page, "Harbor Foods deleted")).toBeVisible();
  await expect(rows(page)).toHaveCount(14);
  await page.reload();
  await expect(rows(page)).toHaveCount(14);
  await expect(row(page, "Harbor Foods")).toHaveCount(0);

  await page.goto("/contacts");
  await expect(rows(page)).toHaveCount(40);
  for (const name of ["Maya Chen", "Luis Ortega", "Hannah Price"]) await expect(cell(page, name, 2)).toHaveText("");
  await page.goto("/deals");
  await expect(rows(page)).toHaveCount(45);
  for (const name of ["Support contract renewal", "Warehouse Wi-Fi", "Cold store sensors"])
    await expect(cell(page, name, 1)).toHaveText("");
});
