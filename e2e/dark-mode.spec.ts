import type { Locator, Page } from "@playwright/test";
import { card, cardsIn, column, lift, moveTo } from "./board";
import { fieldOutlineContrast, focusOutlineContrast, hardToRead, textContrast } from "./contrast";
import { day, deleteDialog, dialog, expect, message, test } from "./fixtures";

type Mode = "light" | "dark";
const PAGE_COLOR = { light: "rgb(240, 244, 245)", dark: "rgb(4, 35, 46)" };

const button = (page: Page, name: string): Locator => page.getByRole("button", { name, exact: true });
/** The button at the bottom of the sidebar. It names the mode it switches to. */
const switchTo = (page: Page, mode: Mode): Locator => button(page, mode === "dark" ? "Dark mode" : "Light mode");
const panel = (page: Page, name: string): Locator => page.getByRole("region", { name, exact: true });

async function expectMode(page: Page, mode: Mode) {
  await expect(page.locator("body")).toHaveCSS("background-color", PAGE_COLOR[mode]);
}

/** Every page from here on opens in dark mode, as if it had been chosen before. */
const chooseDarkBefore = (page: Page) => page.addInitScript(() => localStorage.setItem("accountable-mode", "dark"));

/** Makes every request to the backend fail, except the ones that load a page's own code. */
const loseBackend = (page: Page) =>
  page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) => route.abort(),
  );

/** Points at a place in a chart, given as a share of its width and height, until its figures show. */
async function pointAt(page: Page, chart: string, x: number, y: number) {
  const box = (await panel(page, chart).locator("svg.recharts-surface").boundingBox())!;
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 3 });
  await expect(figuresOnHover(page, chart)).toBeVisible();
}
const figuresOnHover = (page: Page, chart: string): Locator =>
  panel(page, chart).locator(".recharts-tooltip-wrapper > div");

test.describe("the button that switches the mode (A10)", () => {
  test("is on every page, starts from light, and what's chosen is still there after a reload", async ({ page }) => {
    // What the computer is set to makes no difference
    await page.emulateMedia({ colorScheme: "dark" });
    let mode: Mode = "light";
    for (const address of [
      "/",
      "/organizations",
      "/organizations/1",
      "/contacts",
      "/contacts/1",
      "/deals",
      "/deals/1",
      "/pipeline",
      "/nothing/here",
    ]) {
      await page.goto(address);
      await expectMode(page, mode);
      mode = mode === "light" ? "dark" : "light";
      await switchTo(page, mode).click();
      await expectMode(page, mode);
      await page.reload();
      await expect(switchTo(page, mode)).toHaveCount(0);
      await expectMode(page, mode);
    }
  });

  test("works with the keyboard, right after the sections (A8)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Pipeline" }).focus();
    await page.keyboard.press("Tab");
    await expect(switchTo(page, "dark")).toBeFocused();
    await page.keyboard.press("Enter");
    await expectMode(page, "dark");
    await expect(switchTo(page, "light")).toBeFocused();
    await page.keyboard.press("Space");
    await expectMode(page, "light");
  });

  test("keeps what's half typed", async ({ page }) => {
    await page.goto("/contacts/1");
    const form = panel(page, "Log activity");
    await form.getByText("Call", { exact: true }).click();
    await form.getByLabel("Description").fill("Maya wants the renewal by");
    await form.getByLabel("Follow-up date").fill(day(3));
    await switchTo(page, "dark").click();
    await expectMode(page, "dark");
    await expect(form.getByRole("radio", { name: "Call" })).toBeChecked();
    await expect(form.getByLabel("Description")).toHaveValue("Maya wants the renewal by");
    await expect(form.getByLabel("Follow-up date")).toHaveValue(day(3));
  });
});

test("a page in dark mode is dark before the app itself has loaded, so there's no flash (A10)", async ({ page }) => {
  await chooseDarkBefore(page);
  let letGo = () => {};
  const held = new Promise<void>((resolve) => {
    letGo = resolve;
  });
  await page.route("**/src/main.tsx*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  await expectMode(page, "dark");
  await expect(page.locator("#root")).toBeEmpty();
  letGo();
  await expect(switchTo(page, "light")).toBeVisible();
  await expectMode(page, "dark");
});

/** The color of each kind of surface, by its name. */
async function surfaceColors(page: Page): Promise<Record<string, string>> {
  const colorOf = (surface: Locator, property = "background-color") =>
    surface.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

  await page.goto("/");
  const colors: Record<string, string> = {
    page: await colorOf(page.locator("body")),
    panel: await colorOf(panel(page, "Sales figures")),
    "revenue chart's fill": await colorOf(panel(page, "Revenue won").locator(".recharts-area-area"), "fill"),
  };
  await pointAt(page, "Revenue won", 0.5, 0.5);
  colors["figures on hover"] = await colorOf(figuresOnHover(page, "Revenue won"));
  await panel(page, "Needs attention").getByRole("checkbox").first().click();
  await expect(message(page, "Follow-up marked done")).toBeVisible();
  colors.message = await colorOf(page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"));

  await page.goto("/pipeline");
  colors.column = await colorOf(column(page, "New"));
  colors.card = await colorOf(card(page, "Security cameras"));
  await lift(page, "Security cameras");
  colors["dragged card"] = await colorOf(card(page, "Security cameras"));
  await page.keyboard.press("Escape");
  await page.mouse.up();

  await page.goto("/contacts/1");
  await button(page, "Edit").click();
  colors.dialog = await colorOf(dialog(page));
  await dialog(page).getByRole("combobox", { name: "Status" }).click();
  colors.menu = await colorOf(page.getByRole("listbox"));
  return colors;
}

test("every kind of surface follows the mode (A10)", async ({ page }) => {
  const light = await surfaceColors(page);
  await chooseDarkBefore(page);
  const dark = await surfaceColors(page);
  expect(Object.keys(light).filter((surface) => dark[surface] === light[surface])).toEqual([]);
  // What floats has to stand out from what's below it
  expect(dark["dragged card"]).not.toBe(dark.card);
  expect(dark.dialog).not.toBe(dark.panel);
});

test.describe("contrast in dark mode", () => {
  // High enough that no list scrolls, because text that's partly hidden can't be judged
  test.use({ viewport: { width: 1440, height: 2800 } });
  test.beforeEach(({ page }) => chooseDarkBefore(page));

  async function expectReadable(page: Page, within?: string) {
    await expectMode(page, "dark");
    expect(await hardToRead(page, within)).toEqual([]);
  }

  /** Puts the focus on something as the keyboard would, which is when the outline shows. */
  async function focus(target: Locator) {
    await target.page().keyboard.press("Tab");
    await target.focus();
  }

  test("text on every page", async ({ page, expectLogged }) => {
    expectLogged(/404/);
    for (const [address, text] of [
      ["/organizations", "Harbor Foods"],
      ["/organizations/1", "Two warehouses and a cold store."],
      ["/contacts", "Maya Chen"],
      ["/contacts?q=zzz", 'No contacts match "zzz"'],
      ["/contacts/1", "Done, was due"],
      ["/deals", "Barn sensors"],
      ["/deals/11", "Overdue"],
      ["/pipeline", "Barn sensors"],
      ["/nothing/here", "We couldn't find that page"],
      ["/contacts/999", "We couldn't find that contact"],
    ]) {
      await page.goto(address);
      await expect(page.getByRole("main").getByText(text).first()).toBeVisible();
      await expectReadable(page);
    }
  });

  test("text on the dashboard, in its charts and in their figures on hover", async ({ page }) => {
    await page.goto("/");
    // The figures above the bars come last
    await expect(panel(page, "Open pipeline by stage").locator("svg").getByText("$221K")).toBeVisible();
    await expect(panel(page, "Deals won").locator("svg").getByText("3").first()).toBeVisible();
    await expectReadable(page);
    for (const [chart, x, y] of [
      ["Revenue won", 0.93, 0.5],
      ["Deals won", 0.96, 0.5],
      ["Open pipeline by stage", 0.9, 0.5],
    ] as const) {
      await pointAt(page, chart, x, y);
      await expectReadable(page);
    }
    // These are in front of the step they're about, which is see-through while it's pointed at
    await pointAt(page, "Sales funnel", 0.5, 0.1);
    for (const line of await figuresOnHover(page, "Sales funnel").locator("p").all()) {
      expect(await textContrast(line)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("text in the messages after a save", async ({ page, expectLogged }) => {
    expectLogged(/Failed to load resource/);
    await page.goto("/");
    const followUps = panel(page, "Needs attention").getByRole("checkbox");
    await followUps.first().click();
    await expect(message(page, "Follow-up marked done")).toBeVisible();
    await expectReadable(page);
    // Without the first message, which the second one would cover
    await page.reload();
    await loseBackend(page);
    await followUps.first().click();
    await expect(page.getByRole("region", { name: /Notifications/ }).getByText("can't be reached")).toBeVisible();
    await expectReadable(page);
  });

  test("text when a page can't be loaded, or is out of date", async ({ page, expectLogged }) => {
    expectLogged(/Failed to load resource/);
    await loseBackend(page);
    await page.goto("/contacts");
    await expect(page.getByRole("alert")).toContainText("Accountable can't be reached.");
    await expectReadable(page);
    await page.unrouteAll();
    await button(page, "Try again").click();
    await button(page, "Delete Helen Park").click();
    await expect(deleteDialog(page)).toHaveAccessibleDescription("1 activity will be deleted too.");
    await page.route("**/api/contacts", (route) => route.abort());
    await deleteDialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("alert")).toContainText("What you see may be out of date.");
    await expectReadable(page);
  });

  test("text and outlines in a form with problems, and in one that can't be saved", async ({ page, expectLogged }) => {
    expectLogged(/Failed to load resource/);
    await page.goto("/contacts");
    await button(page, "Add contact").click();
    const field = (label: string) => dialog(page).getByLabel(label);
    await field("Email").fill("ada");
    await dialog(page).getByRole("button", { name: "Add contact" }).click();
    await expect(field("Email")).toHaveAccessibleDescription(/Enter an email address/);
    await expectReadable(page);
    for (const label of ["Email", "Phone", "Status", "Organization"]) {
      expect(await fieldOutlineContrast(field(label)), label).toBeGreaterThanOrEqual(3);
    }
    for (const label of ["Name", "Phone"]) {
      await focus(field(label));
      expect(await focusOutlineContrast(field(label)), label).toBeGreaterThanOrEqual(3);
    }
    await field("Name").fill("Ada Brook");
    await field("Email").fill("ada.brook@example.com");
    await loseBackend(page);
    await dialog(page).getByRole("button", { name: "Add contact" }).click();
    await expect(dialog(page).getByRole("alert")).toContainText("Accountable can't be reached.");
    await expectReadable(page);
  });

  test("text in a form's menu and list, and when deleting", async ({ page }) => {
    await page.goto("/deals/1");
    await button(page, "Edit").click();
    await expectReadable(page);
    await dialog(page).getByRole("combobox", { name: "Stage" }).click();
    await expect(page.getByRole("option", { name: "Lost" })).toBeVisible();
    await page.keyboard.press("ArrowDown");
    // Only what's open, because it covers part of the form
    await expectReadable(page, "[role=listbox]");
    // Won, which locks the probability
    await page.getByRole("option", { name: "Won" }).click();
    await expect(dialog(page).getByLabel("Probability (%)")).not.toBeEditable();
    await expectReadable(page);

    await dialog(page).getByRole("combobox", { name: "Main contact" }).click();
    const list = "[aria-label='Search contacts'][role=dialog]";
    await expect(page.locator(list).getByRole("option", { name: "Maya Chen" })).toBeVisible();
    await expectReadable(page, list);
    expect(await fieldOutlineContrast(page.locator(list).locator("[data-slot=input-group]"))).toBeGreaterThanOrEqual(3);
    await page.locator(list).getByRole("combobox").fill("zzz");
    await expect(page.locator(list)).toContainText("Nothing matches");
    await expectReadable(page, list);
    await page.keyboard.press("Escape");
    await dialog(page).getByRole("button", { name: "Cancel" }).click();

    await button(page, "Delete").click();
    await expect(deleteDialog(page)).toHaveAccessibleDescription(/will be deleted too/);
    await expectReadable(page);
    await deleteDialog(page).getByRole("button", { name: "Delete" }).hover();
    await expectReadable(page);
  });

  test("text on a card that's dragged over each column", async ({ page }) => {
    await page.goto("/pipeline");
    for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Lost", "Won"]) {
      const list = (await cardsIn(page, stage).boundingBox())!;
      await lift(page, "Security cameras");
      await moveTo(page, list.x + list.width / 2, list.y + 40);
      await expectReadable(page);
      await page.keyboard.press("Escape");
      await page.mouse.up();
      await expect(page.locator("[data-rfd-placeholder-context-id]")).toHaveCount(0);
    }
  });

  test("text under the pointer", async ({ page }) => {
    for (const [address, targets] of [
      [
        "/contacts",
        [
          page.getByRole("link", { name: "Deals", exact: true }),
          switchTo(page, "light"),
          button(page, "Add contact"),
          page.getByRole("group", { name: "Status" }).getByRole("button", { name: "Leads" }),
          page.getByRole("cell", { name: "Property Manager" }),
          button(page, "Delete Maya Chen"),
        ],
      ],
      [
        "/contacts/1",
        [
          button(page, "Edit"),
          panel(page, "Deals").getByRole("listitem").first(),
          panel(page, "Log activity").getByText("Note", { exact: true }),
          panel(page, "Log activity").getByText("Email", { exact: true }),
          button(page, "Log note"),
        ],
      ],
      ["/pipeline", [button(page, "Add a deal to Proposal"), card(page, "Barn sensors")]],
    ] as const) {
      await page.goto(address);
      for (const target of targets) {
        await target.hover();
        await expectReadable(page);
      }
    }
  });

  test("the outline of what has the keyboard's focus (A8)", async ({ page }) => {
    const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
    for (const [address, targets] of [
      [
        "/contacts",
        [
          page.getByRole("link", { name: "Deals", exact: true }),
          page.getByRole("link", { name: "Contacts", exact: true }),
          switchTo(page, "light"),
          page.getByRole("searchbox"),
          button(page, "Add contact"),
          page.getByRole("group", { name: "Status" }).getByRole("button", { name: "All" }),
          page.getByRole("link", { name: "Maya Chen" }),
          button(page, "Delete Maya Chen"),
        ],
      ],
      ["/contacts/1", [page.getByLabel("Description"), button(page, "Edit"), button(page, "Log note")]],
      ["/", [panel(page, "Needs attention").getByRole("checkbox").first()]],
      ["/pipeline", [card(page, "Barn sensors"), ...STAGES.map((stage) => button(page, `Add a deal to ${stage}`))]],
    ] as const) {
      await page.goto(address);
      for (const target of targets) {
        await focus(target);
        expect(await focusOutlineContrast(target), String(target)).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

test.describe("contrast in dark mode, with nothing in it yet", () => {
  test.use({ startWith: "clear" });

  test("text on every page", async ({ page }) => {
    await chooseDarkBefore(page);
    for (const [address, text] of [
      ["/", "Add your first deal to see how sales are going."],
      ["/organizations", "No organizations yet."],
      ["/contacts", "No contacts yet."],
      ["/deals", "No deals yet."],
      ["/pipeline", "No deals yet."],
    ]) {
      await page.goto(address);
      await expect(page.getByText(text)).toBeVisible();
      await expectMode(page, "dark");
      expect(await hardToRead(page)).toEqual([]);
    }
  });
});
