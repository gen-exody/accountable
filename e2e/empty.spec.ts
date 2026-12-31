import { day, dialog, expect, heading, message, rows, test } from "./fixtures";

test.use({ startWith: "clear" });

test("the empty dashboard says how to start, and each panel stays in place with a message (A6)", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page, "Add your first deal to see how sales are going.")).toBeVisible();
  for (const [name, text] of [
    ["Needs attention", "Follow-ups and late deals show here."],
    ["Revenue won", "Revenue from the deals you win shows here, month by month."],
    ["Sales funnel", "How much of your sales gets as far as each stage shows here."],
    ["Deals won", "The deals you win are counted here, month by month."],
    ["Open pipeline by stage", "The value of your open deals shows here, stage by stage."],
    ["Recent activity", "Notes, calls, emails and stage changes show here."],
  ]) {
    await expect(page.getByRole("region", { name, exact: true }).getByText(text)).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole("region", { name: "Sales figures" })).toContainText("$0Last month $0");

  await page.getByRole("button", { name: "Add contact" }).click();
  await dialog(page).getByLabel("Name").fill("Ada Brook");
  await dialog(page).getByRole("button", { name: "Add contact" }).click();
  await expect(message(page, "Ada Brook added")).toBeVisible();
  await expect(heading(page, "You're up to date.")).toBeVisible();
});

test("the first deal from the dashboard fills the charts it belongs in (A6)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add deal" }).click();
  await dialog(page).getByLabel("Name").fill("Lab cameras");
  await dialog(page).getByLabel("Value (US$)").fill("12000");
  await dialog(page).getByLabel("Expected close date").fill(day(30));
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Lab cameras added")).toBeVisible();
  await expect(heading(page, "You're up to date.")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Open pipeline by stage" }).locator("svg").getByText("$12K"),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Sales funnel" }).locator("svg").getByText("$0")).toHaveCount(4);
  await expect(page.getByText("Revenue from the deals you win shows here, month by month.")).toBeVisible();
});

for (const { path, says, button, name } of [
  {
    path: "/organizations",
    says: "No organizations yet. Add the first company you do business with.",
    button: "Add organization",
    name: "Cedar Point Optics",
  },
  {
    path: "/contacts",
    says: "No contacts yet. Add the first person you deal with.",
    button: "Add contact",
    name: "Ada Brook",
  },
  {
    path: "/deals",
    says: "No deals yet. Add the first sale you're working on.",
    button: "Add deal",
    name: "Lab cameras",
  },
]) {
  test(`${path} says what belongs there, and its button adds the first record, whose page is empty too (A6)`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByText(says)).toBeVisible();
    await page.getByRole("button", { name: button }).click();
    await dialog(page).getByLabel("Name").fill(name);
    if (path === "/deals") {
      await dialog(page).getByLabel("Value (US$)").fill("0");
      await dialog(page).getByLabel("Expected close date").fill(day(30));
    }
    await dialog(page).getByRole("button", { name: button }).click();
    await expect(message(page, `${name} added`)).toBeVisible();
    await expect(rows(page)).toHaveCount(1);
    await page.getByRole("link", { name, exact: true }).click();
    await expect(heading(page, name)).toBeVisible();
    await expect(
      page.getByText(path === "/organizations" ? "No contacts at this organization yet." : "Nothing here yet."),
    ).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Sales figures" })).toBeVisible();
  });
}

test("the lists to pick from say when there's nothing in them yet (A6)", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  for (const { label, says } of [
    { label: "Organization", says: "No organizations yet" },
    { label: "Main contact", says: "No contacts yet" },
  ]) {
    await dialog(page).getByRole("combobox", { name: label, exact: true }).click();
    await expect(page.getByText(says, { exact: true })).toBeVisible();
    await expect(page.getByText("Nothing matches")).toHaveCount(0);
    await page
      .getByPlaceholder(/^Search /)
      .last()
      .fill("harbor");
    await expect(page.getByText('Nothing matches "harbor"')).toBeVisible();
    await page.keyboard.press("Escape");
  }
});

test("the pipeline keeps its columns, and its button adds the first deal (A6)", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByText("No deals yet. Add the first sale you're working on.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("region")).toHaveCount(6);
  await page.getByRole("button", { name: "Add deal" }).click();
  await dialog(page).getByLabel("Name").fill("Lab cameras");
  await dialog(page).getByLabel("Value (US$)").fill("12500");
  await dialog(page).getByLabel("Expected close date").fill(day(30));
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByRole("region", { name: "New" }).getByRole("link", { name: "Lab cameras" })).toBeVisible();
  await expect(page.getByText("No deals yet.")).toHaveCount(0);
});
