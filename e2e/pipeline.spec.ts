import type { Page } from "@playwright/test";
import { card, cardsIn, column, drag, expectColumn, lift, moveTo, namesIn, watchBoard } from "./board";
import { cell, day, dialog, expect, heading, message, shown, test } from "./fixtures";

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
const isMove = (url: URL) => url.pathname.endsWith("/move");
const isList = (url: URL) => url.pathname === "/api/deals";

const openPipeline = (page: Page) => page.getByTestId("open-pipeline");
const expectedRevenue = (page: Page) => page.getByTestId("expected-revenue");
/** A column's number of deals, total value and expected revenue. */
const figures = (page: Page, stage: string) =>
  Promise.all(["count", "value", "expected"].map((name) => column(page, stage).getByTestId(name).textContent()));

/** Everything the board says: the totals, and each column's figures and cards, in order. */
const everything = async (page: Page) => [
  await openPipeline(page).textContent(),
  await expectedRevenue(page).textContent(),
  ...(await Promise.all(STAGES.map((stage) => column(page, stage).textContent()))),
];

/** Holds back every save until it's let go. */
async function holdSaves(page: Page) {
  let letGo = () => {};
  const held = new Promise<void>((resolve) => {
    letGo = resolve;
  });
  await page.route(isMove, async (route) => {
    await held;
    await route.continue();
  });
  return letGo;
}

/** Waits for the board that's loaded after the last save. */
const reloaded = (page: Page) => page.waitForResponse((response) => isList(new URL(response.url())));

test.beforeEach(async ({ page }) => {
  await page.goto("/pipeline");
  await expect(card(page, "Security cameras")).toBeVisible();
});

test("cards show what they should, and open the deal (P1, P4, D8)", async ({ page }) => {
  await expect(card(page, "Barn sensors")).toHaveText(`Barn sensorsFieldstone Farms$27,750Late50%${shown(day(-6))}`);
  await expect(card(page, "Workshop network")).toHaveText(
    `Workshop networkKestrel Robotics$88,50060%${shown(day(46))}`,
  );
  await expect(page.getByRole("main").getByText("Late", { exact: true })).toHaveCount(3);
  expect(await Promise.all(STAGES.map((stage) => figures(page, stage)))).toEqual([
    ["5", "$111,950", "$11,195"],
    ["5", "$133,200", "$33,300"],
    ["4", "$171,150", "$94,425"],
    ["4", "$221,200", "$167,560"],
    ["22", "$611,600", "$611,600"],
    ["5", "$130,000", "$0"],
  ]);
  await expect(openPipeline(page)).toHaveText("$637,500");
  await expect(expectedRevenue(page)).toHaveText("$306,480");
  await card(page, "Barn sensors").click();
  await expect(heading(page, "Barn sensors")).toBeVisible();
});

test("the figures change before the save, and the board is the same after a refresh (P2 to P5, D9)", async ({
  page,
}) => {
  const letGo = await holdSaves(page);
  await drag(page, "Workshop network", { stage: "Negotiation", above: "Managed IT, two years" });
  await expectColumn(page, "Negotiation", [
    "Dock cameras",
    "Checkouts for nine stores",
    "Workshop network",
    "Managed IT, two years",
    "Design studio servers",
  ]);
  // $88,500 went from 60% to 75%
  expect(await figures(page, "Proposal")).toEqual(["3", "$82,650", "$41,325"]);
  expect(await figures(page, "Negotiation")).toEqual(["5", "$309,700", "$233,935"]);
  await expect(openPipeline(page)).toHaveText("$637,500");
  await expect(expectedRevenue(page)).toHaveText("$319,755");
  await expect(card(page, "Workshop network")).toContainText("75%");

  // Into Won, late as it is, and higher in its own column
  await drag(page, "Barn sensors", { stage: "Won", above: "Driver phones" });
  await expect(card(page, "Barn sensors")).toHaveText(`Barn sensorsFieldstone Farms$27,750100%${shown(day())}`);
  await expect(openPipeline(page)).toHaveText("$609,750");
  await drag(page, "Network check", { stage: "Qualified", above: "Guest Wi-Fi upgrade" });
  await expect
    .poll(async () => (await namesIn(page, "Qualified")).slice(0, 3))
    .toEqual(["Site office setup", "Network check", "Guest Wi-Fi upgrade"]);

  const before = await everything(page);
  const board = reloaded(page);
  letGo();
  await board;
  await expect(message(page, "Barn sensors moved to Won")).toBeVisible();
  await expect.poll(() => everything(page)).toEqual(before);
  await page.reload();
  await expect.poll(() => everything(page)).toEqual(before);
  // Won in the pipeline or in the form, the main contact is a customer (D6)
  await page.goto("/deals");
  await expect(cell(page, "Barn sensors", 3)).toHaveText("Won");
});

test("a won deal can be reopened, and its expected date comes back (D5)", async ({ page }) => {
  await drag(page, "Dock cameras", { stage: "Won", above: "Robot cell cabling" });
  await expect(card(page, "Dock cameras")).toContainText(shown(day()));
  await drag(page, "Dock cameras", { stage: "New", above: "Phone system replacement" });
  await expect(card(page, "Dock cameras")).toHaveText(`Dock camerasTidewater Marine$19,60010%${shown(day(9))}`);
  await expect(message(page, "Dock cameras moved to New")).toBeVisible();
  await page.reload();
  await expect(card(page, "Dock cameras")).toHaveText(`Dock camerasTidewater Marine$19,60010%${shown(day(9))}`);
});

for (const width of [1280, 1440]) {
  test.describe(`${width} wide`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("the top, middle and end of a column, and an empty one (P2)", async ({ page }) => {
      await drag(page, "Phone system replacement", { stage: "Proposal", above: "Barn sensors" });
      await drag(page, "Booking kiosks", { stage: "Proposal", above: "Support contract renewal" });
      await expectColumn(page, "Proposal", [
        "Phone system replacement",
        "Barn sensors",
        "Workshop network",
        "Booking kiosks",
        "Support contract renewal",
        "Reception screens",
      ]);
      await drag(page, "Security cameras", { stage: "Negotiation" });
      await expect.poll(async () => (await namesIn(page, "Negotiation")).at(-1)).toBe("Security cameras");
      await drag(page, "Site office setup", { stage: "Qualified" });
      await expect.poll(async () => (await namesIn(page, "Qualified")).at(-1)).toBe("Site office setup");

      for (const name of await namesIn(page, "New"))
        await drag(page, name, { stage: "Lost", above: "Cloud phone trial" });
      await expectColumn(page, "New", []);
      expect(await figures(page, "New")).toEqual(["0", "$0", "$0"]);
      await drag(page, "Dock cameras", { stage: "New" });
      await expectColumn(page, "New", ["Dock cameras"]);
      const before = await everything(page);
      // Every one of the eight moves is saved
      await expect
        .poll(async () => {
          const response = await page.request.get("/api/deals");
          return ((await response.json()) as { name: string; stage: string }[]).find(
            ({ name }) => name === "Dock cameras",
          )?.stage;
        })
        .toBe("New");
      await page.reload();
      await expect.poll(() => everything(page)).toEqual(before);
    });

    test("by keyboard: Space, the arrow keys, Escape and Enter (A8)", async ({ page }) => {
      const before = await everything(page);
      const link = card(page, "Phone system replacement");
      const press = async (...keys: string[]) => {
        for (const key of keys) {
          await page.keyboard.press(key);
          await page.waitForTimeout(300);
        }
      };
      await link.focus();
      await press("Space", "ArrowRight", "ArrowDown", "Escape");
      expect(await everything(page)).toEqual(before);

      await press("Space", "ArrowRight", "Space");
      await expect.poll(() => namesIn(page, "Qualified")).toContain("Phone system replacement");
      await expect(message(page, "Phone system replacement moved to Qualified")).toBeVisible();
      await expect(link).toBeFocused();
      const place = (await namesIn(page, "Qualified")).indexOf("Phone system replacement");
      await press("Space", "ArrowUp", "Space");
      await expect
        .poll(async () => (await namesIn(page, "Qualified")).indexOf("Phone system replacement"))
        .toBe(place - 1);
      const after = await everything(page);
      await page.waitForLoadState("networkidle");
      await page.reload();
      await expect.poll(() => everything(page)).toEqual(after);
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(heading(page, "Phone system replacement")).toBeVisible();
    });
  });
}

test("nothing jumps after a drop, however long the save takes (P5)", async ({ page }) => {
  const letGo = await holdSaves(page);
  await drag(page, "Phone system replacement", { stage: "Proposal", above: "Workshop network" });
  await page.waitForTimeout(350); // the drop's own movement
  const watching = watchBoard(page, 1500);
  await page.waitForTimeout(500);
  letGo();
  expect(await watching).toHaveLength(1);
});

test("a failed save puts the card back, with a message (A5)", async ({ page, expectLogged }) => {
  expectLogged(/Failed to load resource/);
  const before = await everything(page);
  await page.route(isMove, (route) => route.abort());
  await drag(page, "Dock cameras", { stage: "Won", above: "Robot cell cabling" });
  await expect(
    message(
      page,
      "Dock cameras wasn't moved. Accountable can't be reached. Check that it's still running, then try again.",
    ),
  ).toBeVisible();
  await expect.poll(() => everything(page)).toEqual(before);
  // And it can be moved again afterwards
  await page.unroute(isMove);
  await drag(page, "Dock cameras", { stage: "Won", above: "Robot cell cabling" });
  await expect(message(page, "Dock cameras moved to Won")).toBeVisible();
});

test("a saved move stays when the board can't be loaded again, and Try again loads it (A5)", async ({
  page,
  expectLogged,
}) => {
  expectLogged(/Failed to load resource/);
  await page.route(isList, (route) => route.abort());
  await drag(page, "Dock cameras", { stage: "Won", above: "Robot cell cabling" });
  await expect(message(page, "Dock cameras moved to Won")).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("What you see may be out of date.");
  const kept = await everything(page);
  expect((await namesIn(page, "Won"))[0]).toBe("Dock cameras");
  await page.unroute(isList);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(await everything(page)).toEqual(kept);
});

test("a card dropped above one that another tab has moved away is refused, and the board loads again", async ({
  page,
  context,
  expectLogged,
}) => {
  expectLogged(/422/);
  const other = await context.newPage();
  await other.goto("/pipeline");
  await drag(other, "Support contract renewal", { stage: "Lost", above: "Cloud phone trial" });
  await expect(message(other, "Support contract renewal moved to Lost")).toBeVisible();
  await other.close();

  // This tab still shows it in Proposal
  await expect.poll(() => namesIn(page, "Proposal")).toContain("Support contract renewal");
  await drag(page, "Dock cameras", { stage: "Proposal", above: "Support contract renewal" });
  await expect(page.getByText(/^Dock cameras wasn't moved\./)).toBeVisible();
  await expect.poll(() => namesIn(page, "Lost")).toContain("Support contract renewal");
  await expect.poll(() => namesIn(page, "Negotiation")).toContain("Dock cameras");
});

test("add a deal in a column, and it goes to the top (P6)", async ({ page }) => {
  await page.getByRole("button", { name: "Add a deal to Proposal" }).click();
  await expect(dialog(page).getByRole("combobox", { name: "Stage" })).toHaveText("Proposal");
  await expect(dialog(page).getByLabel("Probability (%)")).toHaveValue("50");
  await dialog(page).getByLabel("Name").fill("Lab cameras");
  await dialog(page).getByLabel("Value (US$)").fill("10000");
  await dialog(page).getByLabel("Expected close date").fill(day(20));
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Lab cameras added")).toBeVisible();
  await expect.poll(async () => (await namesIn(page, "Proposal"))[0]).toBe("Lab cameras");
  expect(await figures(page, "Proposal")).toEqual(["5", "$181,150", "$99,425"]);
  await page.reload();
  await expect.poll(async () => (await namesIn(page, "Proposal"))[0]).toBe("Lab cameras");
});

test("a long column scrolls by itself, with its heading in view, also while a card is held near its edge (P7)", async ({
  page,
}) => {
  const won = cardsIn(page, "Won");
  await won.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(card(page, "Office move cabling")).toBeInViewport();
  await expect(column(page, "Won").getByRole("heading")).toBeInViewport();
  await expect(column(page, "Won").getByTestId("value")).toBeInViewport();
  await won.evaluate((element) => {
    element.scrollTop = 0;
  });

  await lift(page, "Reception screens");
  const box = (await won.boundingBox())!;
  await moveTo(page, box.x + box.width / 2, box.y + box.height - 15);
  await expect.poll(() => won.evaluate((element) => element.scrollTop)).toBeGreaterThan(600);
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
  await page.mouse.up();
  await expect.poll(() => namesIn(page, "Won")).toContain("Reception screens");
});
