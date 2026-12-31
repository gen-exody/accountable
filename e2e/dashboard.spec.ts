import type { Locator, Page } from "@playwright/test";
import { cell, day, dialog, expect, heading, message, pickOption, shown, test } from "./fixtures";

const panel = (page: Page, name: string): Locator => page.getByRole("region", { name, exact: true });
const figure = (page: Page, label: string): Locator =>
  panel(page, "Sales figures").locator("dl > div").filter({ hasText: label }).locator("dd");
/** A row of the table behind a chart. */
const chartRow = (page: Page, chart: string, name: string): Locator =>
  page
    .getByRole("table", { name: chart })
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name, exact: true }) })
    .getByRole("cell");
const group = (page: Page, name: string): Locator =>
  panel(page, "Needs attention").getByRole("region", { name, exact: true });

const monthName = (offset: number) => {
  const moment = new Date();
  return new Date(moment.getFullYear(), moment.getMonth() + offset, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(panel(page, "Sales figures")).toBeVisible();
});

test("winning a deal and adding a follow-up change every part (B1 to B9)", async ({ page }) => {
  await expect(heading(page, "2 follow-ups are due today, 3 are overdue and 3 deals are late.")).toBeVisible();
  await expect(figure(page, "Revenue won this month")).toHaveText("$109,800Last month $68,500");
  await expect(figure(page, "Deals won this month")).toHaveText("3Last month 2");
  await expect(figure(page, "Open pipeline")).toHaveText("$637,50018 deals");
  await expect(figure(page, "Expected revenue")).toHaveText("$306,480Value times probability");
  await expect(page.getByRole("table", { name: "Revenue won" }).getByRole("row")).toHaveCount(13);
  await expect(chartRow(page, "Revenue won", monthName(0))).toHaveText("$109,800");
  await expect(chartRow(page, "Deals won", monthName(-1))).toHaveText("2");
  await expect(chartRow(page, "Sales funnel", "New")).toHaveText("$1,379,100");
  await expect(chartRow(page, "Sales funnel", "Won")).toHaveText("$611,600");
  await expect(chartRow(page, "Open pipeline by stage", "Negotiation")).toHaveText(["$221,200", "$167,560"]);
  await expect(group(page, "Overdue").getByRole("listitem")).toHaveCount(6);
  await expect(group(page, "Coming up").getByRole("listitem")).toHaveCount(5);

  // The longest overdue is first. Its row opens the deal, which is won there
  const late = group(page, "Overdue").getByRole("listitem").first();
  await expect(late).toHaveText(`Checkouts for nine stores is late. Worth $72,400.Summit Outfitters${shown(day(-17))}`);
  await late.getByRole("link").click();
  await expect(heading(page, "Checkouts for nine stores")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await pickOption(page, "Stage", "Won");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Checkouts for nine stores saved")).toBeVisible();
  const form = page.getByRole("region", { name: "Log activity" });
  await form.getByLabel("Description").fill("Jonas picks the first store.");
  await form.getByLabel("Follow-up date").fill(day());
  await form.getByRole("button", { name: "Log note" }).click();
  await expect(message(page, "Note logged")).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(heading(page, "3 follow-ups are due today, 3 are overdue and 2 deals are late.")).toBeVisible();
  await expect(figure(page, "Revenue won this month")).toHaveText("$182,200Last month $68,500");
  await expect(figure(page, "Deals won this month")).toHaveText("4Last month 2");
  await expect(figure(page, "Open pipeline")).toHaveText("$565,10017 deals");
  await expect(figure(page, "Expected revenue")).toHaveText("$252,180Value times probability");
  await expect(chartRow(page, "Revenue won", monthName(0))).toHaveText("$182,200");
  await expect(chartRow(page, "Deals won", monthName(0))).toHaveText("4");
  await expect(chartRow(page, "Sales funnel", "New")).toHaveText("$1,379,100");
  await expect(chartRow(page, "Sales funnel", "Won")).toHaveText("$684,000");
  await expect(chartRow(page, "Open pipeline by stage", "Negotiation")).toHaveText(["$148,800", "$113,260"]);
  await expect(group(page, "Overdue").getByRole("listitem")).toHaveCount(5);
  await expect(group(page, "Today")).toContainText("Note: Jonas picks the first store.");
  const recent = panel(page, "Recent activity").getByRole("listitem");
  await expect(recent).toHaveCount(10);
  await expect(recent.nth(0)).toContainText("Note: Jonas picks the first store.");
  await expect(recent.nth(1)).toContainText("Moved from Negotiation to Won");
  await expect(recent.nth(1).getByRole("link", { name: "Checkouts for nine stores" })).toBeVisible();
});

test("a follow-up can be marked done here, and back (B2, T5)", async ({ page }) => {
  const today = group(page, "Today");
  const followUp = today.getByRole("listitem").filter({ hasText: "Maya is choosing between one year and two." });
  await followUp.getByRole("checkbox").click();
  await expect(message(page, "Follow-up marked done")).toBeVisible();
  await expect(heading(page, "1 follow-up is due today, 3 are overdue and 3 deals are late.")).toBeVisible();
  // It keeps its place, ticked, so it can be put back
  await expect(today.getByRole("heading")).toHaveText("Today 1");
  await expect(followUp.getByRole("checkbox")).toBeChecked();
  await expect(followUp.getByRole("checkbox")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(message(page, "Follow-up marked not done")).toBeVisible();
  await expect(heading(page, "2 follow-ups are due today, 3 are overdue and 3 deals are late.")).toBeVisible();
  await expect(followUp.getByRole("checkbox")).not.toBeChecked();

  // Once it's done and you've been somewhere else, it's gone
  await followUp.getByRole("checkbox").click();
  await expect(today.getByRole("heading")).toHaveText("Today 1");
  await followUp.getByRole("link", { name: "Support contract renewal" }).click();
  await expect(heading(page, "Support contract renewal")).toBeVisible();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(today.getByRole("listitem")).toHaveCount(1);
  await expect(followUp).toHaveCount(0);
});

test("a follow-up that can't be saved goes back to not done, with a message (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  await page.route(
    (url) => url.pathname.startsWith("/api/activities"),
    (route) => route.abort(),
  );
  const box = group(page, "Overdue").getByRole("checkbox").first();
  await box.click();
  await expect(
    message(page, "Accountable can't be reached. Check that it's still running, then try again."),
  ).toBeVisible();
  await expect(box).not.toBeChecked();
  await expect(group(page, "Overdue").getByRole("heading")).toHaveText("Overdue 6");
});

test("the open pipeline and expected revenue match the board, also with cents (B10)", async ({ page }) => {
  await page.goto("/deals");
  for (const [name, value, probability] of [
    ["Dock cameras", "19,600.35", "33"],
    ["Barn sensors", "27,750.99", "51"],
    ["Security cameras", "0.01", "7"],
  ]) {
    await page.getByRole("button", { name: `Edit ${name}` }).click();
    await dialog(page).getByLabel("Value (US$)").fill(value);
    await dialog(page).getByLabel("Probability (%)").fill(probability);
    await dialog(page).getByRole("button", { name: "Save" }).click();
    await expect(message(page, `${name} saved`)).toBeVisible();
  }
  await expect(cell(page, "Dock cameras", 4)).toHaveText("$19,600.35");
  await page.getByRole("link", { name: "Pipeline" }).click();
  // 637,500 - 7,250 + 0.35 + 0.99 + 0.01
  await expect(page.getByTestId("open-pipeline")).toHaveText("$630,251.35");
  const expected = await page.getByTestId("expected-revenue").textContent();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(figure(page, "Open pipeline").locator(".num").first()).toHaveText("$630,251.35");
  await expect(figure(page, "Expected revenue").locator(".num").first()).toHaveText(expected!);
});

test("the charts show exact figures on hover, and with the arrow keys", async ({ page }) => {
  const hover = async (chart: string, x: number, y: number) => {
    const box = (await panel(page, chart).locator("svg.recharts-surface").boundingBox())!;
    await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 3 });
  };
  await hover("Revenue won", 0.93, 0.5);
  await expect(panel(page, "Revenue won").locator(".recharts-tooltip-wrapper")).toHaveText(`$109,800${monthName(0)}`);
  await hover("Deals won", 0.96, 0.5);
  await expect(panel(page, "Deals won").locator(".recharts-tooltip-wrapper")).toHaveText(`3 deals won${monthName(0)}`);
  await hover("Sales funnel", 0.5, 0.1);
  await expect(panel(page, "Sales funnel").locator(".recharts-tooltip-wrapper")).toHaveText("$1,379,100Reached New");
  await hover("Open pipeline by stage", 0.9, 0.5);
  await expect(panel(page, "Open pipeline by stage").locator(".recharts-tooltip-wrapper")).toHaveText(
    "$221,200$167,560 expectedNegotiation, 4 deals",
  );
  await page.mouse.move(300, 20);

  await panel(page, "Deals won").locator("svg.recharts-surface").focus();
  await page.keyboard.press("ArrowRight");
  await expect(panel(page, "Deals won").locator(".recharts-tooltip-wrapper")).toContainText("won");
});

test("the arrow keys go down the sales funnel and back up (A8)", async ({ page }) => {
  await panel(page, "Sales funnel").locator("svg.recharts-surface").focus();
  for (const [key, stage] of [
    ["ArrowDown", "Qualified"],
    ["ArrowRight", "Proposal"],
    ["ArrowUp", "Qualified"],
    ["ArrowLeft", "New"],
  ]) {
    await page.keyboard.press(key);
    await expect(panel(page, "Sales funnel").locator(".recharts-tooltip-wrapper")).toContainText(`Reached ${stage}`);
  }
});

for (const [width, height] of [
  [1440, 900],
  [1280, 720],
]) {
  test(`everything fits on one screen at ${width} by ${height} (B11)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(panel(page, "Sales figures")).toBeInViewport({ ratio: 1 });
    for (const name of [
      "Needs attention",
      "Revenue won",
      "Sales funnel",
      "Deals won",
      "Open pipeline by stage",
      "Recent activity",
    ]) {
      await expect(panel(page, name)).toBeInViewport({ ratio: 1 });
    }
    await expect(group(page, "Overdue").getByRole("listitem").first()).toBeInViewport({ ratio: 1 });
    // Every stage has its name and figures in the charts
    for (const text of ["Negotiation", "$168K"]) {
      await expect(panel(page, "Open pipeline by stage").locator("svg").getByText(text)).toBeInViewport({ ratio: 1 });
    }
    const page_ = await page.evaluate(() => {
      const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
      return { down: scrollHeight - clientHeight, across: scrollWidth - clientWidth };
    });
    expect(page_).toEqual({ down: 0, across: 0 });
  });
}

test("in a lower window the page scrolls instead", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBe(720);
});
