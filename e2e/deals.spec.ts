import {
  cell,
  day,
  deleteDialog,
  dialog,
  expect,
  heading,
  message,
  names,
  pickOption,
  pickRecord,
  row,
  rows,
  shown,
  test,
} from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/deals");
  await expect(rows(page)).toHaveCount(45);
});

test("add with only what's required, then edit, and both are still there after a refresh (A3, A4)", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Add deal" }).click();
  await dialog(page).getByLabel("Name").fill("Lab cameras");
  await dialog(page).getByLabel("Value (US$)").fill("12,500.50");
  await dialog(page).getByLabel("Expected close date").fill(day(30));
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Lab cameras added")).toBeVisible();
  await page.reload();
  await expect(row(page, "Lab cameras").locator("td")).toHaveText([
    "Lab cameras",
    "",
    "",
    "New",
    "$12,500.50",
    "10%",
    shown(day(30)),
    "",
  ]);

  await page.getByRole("button", { name: "Edit Lab cameras" }).click();
  await expect(dialog(page).getByLabel("Value (US$)")).toHaveValue("12,500.50");
  await dialog(page).getByLabel("Value (US$)").fill("13000");
  await dialog(page).getByLabel("Probability (%)").fill("15");
  await pickRecord(page, "Organization", "Harbor Foods");
  await pickRecord(page, "Main contact", "Hannah Price");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Lab cameras saved")).toBeVisible();
  await page.reload();
  await expect(row(page, "Lab cameras").locator("td")).toHaveText([
    "Lab cameras",
    "Harbor Foods",
    "Hannah Price",
    "New",
    "$13,000",
    "15%",
    shown(day(30)),
    "",
  ]);
});

test("win a deal in the form, and reopen it (D1 to D6)", async ({ page }) => {
  const expectedDate = await cell(page, "Workshop network", 6).textContent();
  await page.getByRole("button", { name: "Edit Workshop network" }).click();
  await expect(dialog(page).getByLabel("Probability (%)")).toHaveValue("60");
  await pickOption(page, "Stage", "Won");
  await expect(dialog(page).getByLabel("Probability (%)")).toHaveValue("100");
  await expect(dialog(page).getByLabel("Close date", { exact: true })).toHaveValue(day());
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Workshop network saved")).toBeVisible();
  await page.reload();
  await expect(row(page, "Workshop network").locator("td").nth(3)).toHaveText("Won");
  await expect(cell(page, "Workshop network", 5)).toHaveText("100%");
  await expect(cell(page, "Workshop network", 6)).toHaveText(shown(day()));
  // Leila was Qualified
  await page.goto("/contacts");
  await expect(cell(page, "Leila Farouk", 5)).toHaveText("Customer");

  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Workshop network" }).click();
  await pickOption(page, "Stage", "Negotiation");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Workshop network saved")).toBeVisible();
  await page.reload();
  await expect(cell(page, "Workshop network", 3)).toHaveText("Negotiation");
  await expect(cell(page, "Workshop network", 5)).toHaveText("75%");
  await expect(cell(page, "Workshop network", 6)).toHaveText(expectedDate!);
  await page.goto("/contacts");
  await expect(cell(page, "Leila Farouk", 5)).toHaveText("Customer");
});

test("late deals have a badge, and a closed deal's date can't be in the future (D7, D8)", async ({ page }) => {
  await expect(rows(page).filter({ hasText: "Late" }).locator("td:first-child")).toHaveText([
    "Site office setup",
    "Barn sensors",
    "Checkouts for nine stores",
  ]);
  await page.getByRole("button", { name: "Edit Barn sensors" }).click();
  await expect(dialog(page).getByText("Late")).toBeVisible();
  await dialog(page).getByLabel("Expected close date").fill(day());
  await expect(dialog(page).getByText("Late")).toBeHidden();
  await pickOption(page, "Stage", "Lost");
  await dialog(page).getByLabel("Close date", { exact: true }).fill(day(1));
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page).getByText("A closed deal's close date can't be later than today.")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(cell(page, "Barn sensors", 3)).toHaveText("Proposal");
});

test("search and sort (L1, L2)", async ({ page }) => {
  await page.getByRole("button", { name: "Value" }).click();
  await expect.poll(async () => (await names(page))[0]).toBe("Network check");
  await page.getByRole("button", { name: "Value" }).click();
  await expect
    .poll(async () => (await names(page)).slice(0, 3))
    .toEqual(["Managed IT, two years", "Workshop network", "Checkouts for nine stores"]);
  await page.getByRole("searchbox").fill("greta");
  await expect.poll(() => names(page)).toEqual(["Dock cameras", "Phone system"]);
});

test("clicking anywhere on a row opens its page, with links to the organization and contact (L4, D1, D8)", async ({
  page,
}) => {
  await cell(page, "Barn sensors", 4).click();
  await expect(page).toHaveURL(/\/deals\/\d+$/);
  await expect(heading(page, "Barn sensors")).toBeVisible();
  for (const text of ["Late", "Proposal", "$27,750", "50%", "$13,875", shown(day(-6))]) {
    await expect(page.getByRole("main").getByText(text, { exact: true })).toBeVisible();
  }
  await page.getByRole("region", { name: "Main contact" }).getByRole("link", { name: "Walt Hensley" }).click();
  await expect(heading(page, "Walt Hensley")).toBeVisible();
  await page.goBack();
  await page.getByRole("region", { name: "Organization" }).getByRole("link", { name: "Fieldstone Farms" }).click();
  await expect(heading(page, "Fieldstone Farms")).toBeVisible();
});

test("edit and delete from its own page (A3, A4, X3)", async ({ page }) => {
  await cell(page, "Booking kiosks", 4).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await dialog(page).getByLabel("Value (US$)").fill("15000");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Booking kiosks saved")).toBeVisible();
  await expect(page.getByText("$15,000")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(deleteDialog(page)).toHaveAccessibleDescription("Its 1 activity will be deleted too.");
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(rows(page)).toHaveCount(44);
});

test("delete asks first with real numbers, and the contact stays (X3)", async ({ page }) => {
  await page.getByRole("button", { name: "Delete Dock cameras" }).click();
  await expect(deleteDialog(page)).toHaveAccessibleDescription("Its 2 activities and its history will be deleted too.");
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(message(page, "Dock cameras deleted")).toBeVisible();
  await page.reload();
  await expect(rows(page)).toHaveCount(44);
  await page.goto("/contacts");
  await expect(row(page, "Greta Olsen")).toBeVisible();
  await page.goto("/organizations");
  await expect(row(page, "Tidewater Marine")).toBeVisible();
});
