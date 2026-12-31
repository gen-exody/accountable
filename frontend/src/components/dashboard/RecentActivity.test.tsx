import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { show } from "@/test-app";
import { anActivity, aStageChange } from "@/test-data";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
});
afterEach(() => {
  vi.useRealTimers();
});

it("shows activities and stage changes in the order they come, each linked to its deal or contact (B8)", () => {
  const entries = [
    anActivity({ at: new Date(2026, 11, 28, 9, 5).toISOString(), deal: { id: 7, name: "Dock cameras" } }),
    aStageChange({ at: new Date(2026, 11, 27, 23, 59).toISOString(), deal: { id: 8, name: "Barn sensors" } }),
    anActivity({
      id: 2,
      type: "Note",
      description: "Met at the trade fair.",
      at: new Date(2026, 11, 1, 15).toISOString(),
      deal: null,
      contact: { id: 3, name: "Greta Olsen" },
    }),
  ];
  show(<RecentActivity entries={entries} />, "/");

  const rows = within(screen.getByRole("region", { name: "Recent activity" })).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "Call: Greta wants a second quote.Dock cameras, Today, 9:05 AM",
    "Moved from New to QualifiedBarn sensors, Dec 27, 2026",
    "Note: Met at the trade fair.Greta Olsen, Dec 1, 2026",
  ]);
  expect(rows.map((row) => within(row).getByRole("link").getAttribute("href"))).toEqual([
    "/deals/7",
    "/deals/8",
    "/contacts/3",
  ]);
});
