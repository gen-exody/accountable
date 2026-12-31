import {
  cell,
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
  test,
} from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/contacts");
  await expect(rows(page)).toHaveCount(40);
});

test("add with only a name, then edit, and both are still there after a refresh (A3, A4)", async ({ page }) => {
  await page.getByRole("button", { name: "Add contact" }).click();
  await dialog(page).getByLabel("Name").fill("Ada Brook");
  await dialog(page).getByRole("button", { name: "Add contact" }).click();
  await expect(message(page, "Ada Brook added")).toBeVisible();
  await page.reload();
  await expect(row(page, "Ada Brook").locator("td")).toHaveText(["Ada Brook", "", "", "", "", "Lead", ""]);

  await page.getByRole("button", { name: "Edit Ada Brook" }).click();
  await dialog(page).getByLabel("Email").fill("ada");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page).getByLabel("Email")).toHaveAccessibleDescription(
    /Enter an email address, such as name@example.com./,
  );
  await dialog(page).getByLabel("Email").fill("ada.brook@example.com");
  await dialog(page).getByLabel("Phone").fill("(206) 555-0199");
  await dialog(page).getByLabel("Job title").fill("Buyer");
  await pickOption(page, "Status", "Qualified");
  await pickRecord(page, "Organization", "Harbor Foods");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Ada Brook saved")).toBeVisible();
  await page.reload();
  await expect(row(page, "Ada Brook").locator("td")).toHaveText([
    "Ada Brook",
    "Buyer",
    "Harbor Foods",
    "ada.brook@example.com",
    "(206) 555-0199",
    "Qualified",
    "",
  ]);

  // An optional field can be emptied again
  await page.getByRole("button", { name: "Edit Ada Brook" }).click();
  await dialog(page).getByRole("combobox", { name: "Organization" }).click();
  await page.getByRole("option", { name: "No organization" }).click();
  await dialog(page).getByLabel("Phone").fill("");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(cell(page, "Ada Brook", 2)).toHaveText("");
  await expect(cell(page, "Ada Brook", 4)).toHaveText("");
});

test("each filter's count and rows, with a search as well (C1)", async ({ page }) => {
  const filter = (name: string) => page.getByRole("group", { name: "Status" }).getByRole("button", { name });
  for (const [name, count, status] of [
    ["Leads", 14, "Lead"],
    ["Qualified", 10, "Qualified"],
    ["Customers", 16, "Customer"],
  ] as const) {
    await expect(filter(name)).toHaveText(`${name}${count}`);
    await filter(name).click();
    await expect(rows(page)).toHaveCount(count);
    await expect(rows(page).locator("td:nth-child(6)")).toHaveText(Array(count).fill(status));
  }
  await expect(page).toHaveURL(/status=Customer/);

  // Harbor Foods has two customers and a lead
  await page.getByRole("searchbox").fill("harbor");
  await expect(rows(page)).toHaveCount(2);
  await expect(filter("All")).toHaveText("All3");
  await expect(filter("Customers")).toHaveText("Customers2");
  await filter("Leads").click();
  await expect.poll(() => names(page)).toEqual(["Hannah Price"]);
  await page.reload();
  await expect(rows(page)).toHaveCount(1);
  await filter("All").click();
  await page.getByRole("searchbox").fill("");
  await expect(rows(page)).toHaveCount(40);
});

test("search and sort, with empty values last (L1, L2)", async ({ page }) => {
  await page.getByRole("button", { name: "Organization" }).click();
  await expect(rows(page).first().locator("td").nth(2)).toHaveText("Alder and Finch");
  await expect(rows(page).last().locator("td").nth(2)).toHaveText("");
  await page.getByRole("button", { name: "Organization" }).click();
  await expect(rows(page).first().locator("td").nth(2)).toHaveText("Tidewater Marine");
  await expect(rows(page).last().locator("td").nth(2)).toHaveText("");
  await page.getByRole("searchbox").fill("OWNER");
  await expect.poll(async () => (await names(page)).sort()).toEqual(["Nadia Rahman", "Owen Maddox", "Walt Hensley"]);
});

test("clicking anywhere on a row opens its page, with links to the organization and deals (L4, C2)", async ({
  page,
}) => {
  await cell(page, "Maya Chen", 1).click();
  await expect(page).toHaveURL(/\/contacts\/1$/);
  await expect(heading(page, "Maya Chen")).toBeVisible();
  for (const text of ["Operations Director", "maya.chen@example.com", "(206) 555-0110", "Customer"]) {
    await expect(page.getByRole("main").getByText(text, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "Organization" }).getByRole("link")).toHaveText(["Harbor Foods"]);
  const deals = page.getByRole("region", { name: "Deals" });
  await expect(deals.getByRole("link")).toHaveText(["Support contract renewal", "Cold store sensors"]);
  await deals.getByRole("link", { name: "Cold store sensors" }).click();
  await expect(heading(page, "Cold store sensors")).toBeVisible();
  await page.getByRole("region", { name: "Main contact" }).getByRole("link", { name: "Maya Chen" }).click();
  await expect(heading(page, "Maya Chen")).toBeVisible();
});

test("edit and delete from their own page (A3, A4, X2)", async ({ page }) => {
  await cell(page, "Helen Park", 1).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await pickOption(page, "Status", "Qualified");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Helen Park saved")).toBeVisible();
  await expect(page.getByRole("main").getByText("Qualified", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(deleteDialog(page)).toHaveAccessibleDescription("1 activity will be deleted too.");
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(rows(page)).toHaveCount(39);
});

test("delete asks first with real numbers, and the deals stay (X2)", async ({ page }) => {
  await page.getByRole("button", { name: "Delete Maya Chen" }).click();
  await expect(deleteDialog(page)).toHaveAccessibleDescription(
    "1 activity will be deleted too. 2 deals stay, with no main contact.",
  );
  await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
  await expect(message(page, "Maya Chen deleted")).toBeVisible();
  await expect(rows(page)).toHaveCount(39);
  await page.reload();
  await expect(rows(page)).toHaveCount(39);

  await page.goto("/deals");
  await expect(rows(page)).toHaveCount(45);
  for (const name of ["Support contract renewal", "Cold store sensors"])
    await expect(cell(page, name, 2)).toHaveText("");
});
