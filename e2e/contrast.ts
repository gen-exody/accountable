import type { Locator, Page } from "@playwright/test";
import axe from "axe-core";

/** Finds what's hard to see on the screen. The contrast that's needed is in `docs/spec.md`, under Colors. */

type AxeColor = { alpha: number; parseString: (color: string) => void };
/** The part of axe that works with colors, which its types leave out. */
type AxeColors = {
  Color: new () => AxeColor;
  getOwnBackgroundColor: (style: CSSStyleDeclaration) => AxeColor;
  getContrast: (background: AxeColor, foreground: AxeColor) => number;
};

declare global {
  interface Window {
    axe: Pick<typeof axe, "run"> & { commons: { color: AxeColors } };
    /** The contrast of a color with the nearest solid background, starting at an element and going outwards. */
    contrastAt: (element: Element, color: string) => number;
  }
}

const SMALL_TEXT = 4.5;

async function prepare(page: Page) {
  // A color that's still fading isn't the one to check
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
  await page.evaluate(axe.source);
  await page.evaluate(() => {
    const { Color, getContrast, getOwnBackgroundColor } = window.axe.commons.color;
    window.contrastAt = (element, color) => {
      const foreground = new Color();
      foreground.parseString(color);
      for (let behind: Element | null = element; behind; behind = behind.parentElement) {
        const background = getOwnBackgroundColor(getComputedStyle(behind));
        if (background.alpha === 1) return getContrast(background, foreground);
      }
      throw new Error("There's no solid background");
    };
  });
}

/** The text with too little contrast, and the text that can't be judged, because that may have too little as well. */
export async function hardToRead(page: Page, within = "body"): Promise<string[]> {
  await prepare(page);
  return [...(await hardToReadOutsideCharts(page, within)), ...(await hardToReadInCharts(page, within))];
}

const hardToReadOutsideCharts = (page: Page, within: string): Promise<string[]> =>
  page.evaluate(async (include) => {
    const { violations, incomplete } = await window.axe.run(
      { include, exclude: "svg text" },
      { runOnly: ["color-contrast"] },
    );
    const nodes = [...violations, ...incomplete].flatMap((result) => result.nodes);
    // Axe doesn't judge an empty field or a single character that has too little contrast
    const leftOut = ["emptyValue", "shortTextContent"];
    return nodes
      .filter(({ any: [check] }) => !leftOut.includes(check.data?.messageKey))
      .map(({ html, any: [check] }) => `${html} ${check.message}`);
  }, within);

/** Axe reads `color`, but text in a chart has its color in `fill`. It's all small, and on the panel, never on a bar. */
const hardToReadInCharts = (page: Page, within: string): Promise<string[]> =>
  page.locator(within).evaluate(
    (scope, needed) =>
      [...scope.querySelectorAll("svg text")]
        .map((text) => ({ text, contrast: window.contrastAt(text, getComputedStyle(text).fill) }))
        .filter(({ contrast }) => contrast < needed)
        .map(({ text, contrast }) => `"${text.textContent}" in a chart has a contrast of ${contrast.toFixed(2)}`),
    SMALL_TEXT,
  );

/** The contrast of text that axe can't judge, because it's in front of something see-through. */
export async function textContrast(text: Locator): Promise<number> {
  await prepare(text.page());
  return text.evaluate((element) => window.contrastAt(element, getComputedStyle(element).color));
}

/** The contrast of a field's outline with the field and with what's around it, whichever is less. */
export async function fieldOutlineContrast(field: Locator): Promise<number> {
  await prepare(field.page());
  return field.evaluate((element) => {
    const { borderTopColor, borderTopWidth } = getComputedStyle(element);
    if (!parseFloat(borderTopWidth)) return 0;
    return Math.min(...[element, element.parentElement!].map((side) => window.contrastAt(side, borderTopColor)));
  });
}

/** The contrast of the focus outline with what it's drawn on, or 0 when there's none. */
export async function focusOutlineContrast(focused: Locator): Promise<number> {
  await prepare(focused.page());
  return focused.evaluate((element) => {
    const { outlineColor, outlineStyle, outlineOffset } = getComputedStyle(element);
    if (outlineStyle === "none") return 0;
    // A card's is inside the card. The others are drawn around the element.
    return window.contrastAt(parseFloat(outlineOffset) < 0 ? element : element.parentElement!, outlineColor);
  });
}
