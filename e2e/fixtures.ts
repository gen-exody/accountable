import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { DATABASE, REAL_DATABASE } from "./settings";

export { expect };

const real = (file: string) => (existsSync(file) ? realpathSync(file) : path.resolve(file));

/** Runs `seed` or `clear`, the same commands the user has, on a test database. */
export function run(command: "seed" | "clear", database = DATABASE) {
  if (real(database) === real(REAL_DATABASE)) throw new Error("The tests must not use the real database.");
  execFileSync("uv", ["run", "--quiet", "python", "-I", "-m", "accountable.commands", command], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, ACCOUNTABLE_DB: database, VIRTUAL_ENV: undefined },
    stdio: ["ignore", "ignore", "inherit"],
  });
}

type Fixtures = {
  /** The command that prepares the data before each test. */
  startWith: "seed" | "clear";
  data: void;
  /** Names an error the test causes on purpose, such as a refused save. It must then happen. Any other error fails the test. */
  expectLogged: (error: RegExp) => void;
};

/** Every test starts from fresh sample data, and fails if the browser logs an error or a warning it didn't name. */
export const test = base.extend<Fixtures>({
  startWith: ["seed", { option: true }],
  data: [
    async ({ startWith }, use) => {
      run(startWith);
      await use();
    },
    { auto: true },
  ],
  expectLogged: [
    async ({ context }, use) => {
      const logged: string[] = [];
      const expected: RegExp[] = [];
      context.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) logged.push(`${message.text()} ${message.location().url}`);
      });
      context.on("weberror", (error) => logged.push(String(error.error())));
      await use((error) => void expected.push(error));
      expect(logged.filter((line) => !expected.some((error) => error.test(line)))).toEqual([]);
      for (const error of expected)
        expect(
          logged.some((line) => error.test(line)),
          `${error} was logged`,
        ).toBe(true);
    },
    { auto: true },
  ],
});

/** A date some days from today, such as `2026-12-28`, the way date fields hold it. */
export function day(offset = 0): string {
  const moment = new Date();
  moment.setDate(moment.getDate() + offset);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}

/** The same date as it's shown, such as `Dec 28, 2026`. */
export const shown = (isoDate: string): string =>
  new Date(`${isoDate}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const heading = (page: Page, name: string): Locator =>
  page.getByRole("heading", { level: 1, name, exact: true });
export const dialog = (page: Page): Locator => page.getByRole("dialog");
export const deleteDialog = (page: Page): Locator => page.getByRole("alertdialog");
/** The short message after a save. */
export const message = (page: Page, text: string): Locator =>
  page.getByRole("region", { name: /Notifications/ }).getByText(text, { exact: true });

/** The rows of a table, without the heading. */
export const rows = (page: Page): Locator => page.getByRole("main").getByRole("table").locator("tbody tr");
export const row = (page: Page, name: string): Locator =>
  rows(page).filter({ has: page.getByRole("link", { name, exact: true }) });
export const cell = (page: Page, name: string, position: number): Locator =>
  row(page, name).locator("td").nth(position);
/** The first column of every row, from the top. */
export const names = (page: Page): Promise<string[]> => rows(page).locator("td:first-child").allTextContents();

/** Picks a record in a list you can search. */
export async function pickRecord(page: Page, label: string, name: string) {
  await dialog(page).getByRole("combobox", { name: label, exact: true }).click();
  await page
    .getByPlaceholder(/^Search /)
    .last()
    .fill(name);
  await page.getByRole("option", { name }).first().click();
}

export async function pickOption(page: Page, label: string, name: string) {
  await dialog(page).getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}
