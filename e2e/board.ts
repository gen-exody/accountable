import { expect, type Locator, type Page } from "@playwright/test";

/** Helpers for the pipeline board. */
export const column = (page: Page, stage: string): Locator => page.getByRole("region", { name: stage, exact: true });
export const cardsIn = (page: Page, stage: string): Locator => column(page, stage).getByTestId("cards");
export const card = (page: Page, name: string): Locator => page.getByRole("main").getByRole("link", { name });

export const namesIn = (page: Page, stage: string): Promise<string[]> =>
  cardsIn(page, stage).locator("a[href] > span:first-child").allTextContents();

async function middle(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Not on the screen");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

/** Picks a card up. Small steps, because the library ignores a jump straight to the target. */
export async function lift(page: Page, name: string) {
  const from = await middle(card(page, name));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 4, from.y + 8, { steps: 4 });
}

export async function moveTo(page: Page, x: number, y: number) {
  await page.mouse.move(x, y, { steps: 20 });
  // The other cards take 200ms to make room
  await page.waitForTimeout(250);
}

/** Drags a card by mouse, above another card, or to the end of a column. */
export async function drag(page: Page, name: string, to: { stage: string; above?: string }) {
  await lift(page, name);
  if (to.above) {
    const target = await middle(card(page, to.above));
    const from = target.box;
    await moveTo(page, from.x + from.width / 2, from.y + 12);
  } else {
    const list = await middle(cardsIn(page, to.stage));
    const last = cardsIn(page, to.stage).locator("a[href]").last();
    const bottom = (await last.count()) ? (await middle(last)).box : null;
    await moveTo(page, list.x, bottom ? Math.min(bottom.y + bottom.height + 40, 880) : list.box.y + 60);
  }
  await page.mouse.up();
  // The card takes 200ms to settle, and is on the board after that
  await expect(page.locator("[data-rfd-placeholder-context-id]")).toHaveCount(0);
}

/** Watches the board for a while and returns every different arrangement of cards it showed, frame by frame. */
export const watchBoard = (page: Page, milliseconds: number): Promise<string[]> =>
  page.evaluate(async (duration) => {
    const seen: string[] = [];
    const end = performance.now() + duration;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const now = [...document.querySelectorAll("[data-testid=cards]")]
        .map((list) =>
          [...list.querySelectorAll("a[href]")]
            .map((link) => {
              const { x, y } = link.getBoundingClientRect();
              return `${link.firstElementChild?.textContent}@${Math.round(x)},${Math.round(y)}`;
            })
            .join("|"),
        )
        .join(" / ");
      if (seen.at(-1) !== now) seen.push(now);
    }
    return seen;
  }, milliseconds);

export async function expectColumn(page: Page, stage: string, names: string[]) {
  await expect.poll(() => namesIn(page, stage)).toEqual(names);
}
