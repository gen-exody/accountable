import type { Page } from "@playwright/test";
import { expect, names, rows, test } from "./fixtures";

test.use({ startWith: "clear" });

const COUNT = 1_000;
const WITHIN = 1_000;

/** How long it takes from an action until the table has this many rows, with this name first. */
async function timed(page: Page, action: () => Promise<void>, count: number, first: string): Promise<number> {
  const watching = page.evaluate(
    ([wantedCount, wantedFirst]) =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        const check = () => {
          const found = document.querySelectorAll("tbody tr");
          if (found.length === wantedCount && found[0].querySelector("td")?.textContent === wantedFirst)
            resolve(performance.now() - start);
          else requestAnimationFrame(check);
        };
        const already = document.querySelectorAll("tbody tr");
        if (already.length === wantedCount && already[0].querySelector("td")?.textContent === wantedFirst) {
          throw new Error("The table already looks like this, so there's nothing to time");
        }
        check();
      }),
    [count, first] as const,
  );
  await action();
  return watching;
}

test("a table with 1,000 contacts shows them all, and searches and sorts within a second (L6)", async ({ page }) => {
  const number = (index: number) => String(index).padStart(4, "0");
  const contacts = Array.from({ length: COUNT }, (_, index) => ({
    name: `Contact ${number(index)}`,
    email: `contact${number(index)}@example.com`,
    phone: `(206) 555-${number(COUNT - 1 - index)}`,
    job_title: ["Buyer", "Owner", "Office Manager"][index % 3],
    status: ["Lead", "Qualified", "Customer"][index % 3],
  }));
  while (contacts.length) {
    const added = await Promise.all(contacts.splice(0, 25).map((data) => page.request.post("/api/contacts", { data })));
    expect(added.every((response) => response.status() === 201)).toBe(true);
  }

  await page.goto("/contacts");
  await expect(rows(page)).toHaveCount(COUNT);
  expect((await names(page)).at(-1)).toBe("Contact 0999");

  const search = page.getByRole("searchbox");
  const times = {
    // Three letters, the way someone types them
    search: await timed(page, () => search.pressSequentially("OWN"), 333, "Contact 0001"),
    clear: await timed(page, () => search.fill(""), COUNT, "Contact 0000"),
    reverse: await timed(page, () => page.getByRole("button", { name: "Name" }).click(), COUNT, "Contact 0999"),
    sort: await timed(page, () => page.getByRole("button", { name: "Email" }).click(), COUNT, "Contact 0000"),
    filter: await timed(page, () => page.getByRole("button", { name: "Customers" }).click(), 333, "Contact 0002"),
  };
  console.log(
    `Milliseconds with ${COUNT} contacts: ${JSON.stringify(times, (_, value) => (typeof value === "number" ? Math.round(value) : value))}`,
  );
  for (const [what, time] of Object.entries(times)) expect(time, what).toBeLessThan(WITHIN);
});
