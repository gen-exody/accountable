import { existsSync, rmSync } from "node:fs";
import { startApp } from "./app";
import { dialog, expect, heading, message, row, rows, run, test } from "./fixtures";
import { RESTART } from "./settings";

test.use({ baseURL: `http://localhost:${RESTART.webPort}` });

test("the first start, restarts, clear and seed, none of which change the mode", async ({ page }) => {
  test.setTimeout(120_000);
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  /** The button names the other mode (A10). */
  const expectDarkMode = () => expect(page.getByRole("button", { name: "Light mode" })).toBeVisible();
  const restart = async () => {
    // An open page would only log that it lost the app
    await page.goto("about:blank");
    await app?.stop();
    app = await startApp();
  };

  try {
    // With no database, it opens on a dashboard with data
    for (const ending of ["", "-wal", "-shm", "-journal"]) rmSync(RESTART.database + ending, { force: true });
    expect(existsSync(RESTART.database)).toBe(false);
    await restart();
    await page.goto("/");
    await expect(heading(page, "2 follow-ups are due today, 3 are overdue and 3 deals are late.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Sales figures" })).toContainText("$637,500");
    await page.getByRole("button", { name: "Dark mode" }).click();
    await expectDarkMode();

    // A change is still there after the app is stopped and started
    await page.goto("/organizations");
    await page.getByRole("button", { name: "Add organization" }).click();
    await dialog(page).getByLabel("Name").fill("Cedar Point Optics");
    await dialog(page).getByRole("button", { name: "Add organization" }).click();
    await expect(message(page, "Cedar Point Optics added")).toBeVisible();
    await restart();
    await page.goto("/organizations");
    await expect(row(page, "Cedar Point Optics")).toBeVisible();
    await expect(rows(page)).toHaveCount(16);
    await expectDarkMode();

    // `clear` works while the app is running, and it stays empty through a restart
    run("clear", RESTART.database);
    await page.reload();
    await expect(page.getByText("No organizations yet. Add the first company you do business with.")).toBeVisible();
    await expectDarkMode();
    await restart();
    await page.goto("/");
    await expect(heading(page, "Add your first deal to see how sales are going.")).toBeVisible();

    // `seed` brings the sample data back, without the change
    run("seed", RESTART.database);
    await page.goto("/organizations");
    await expect(rows(page)).toHaveCount(15);
    await expect(row(page, "Cedar Point Optics")).toHaveCount(0);
    await expectDarkMode();
    await page.goto("about:blank");
  } finally {
    await app?.stop();
  }
});
