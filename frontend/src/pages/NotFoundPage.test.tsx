import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { show } from "@/test-app";

it("says the page can't be found, with a link to the dashboard (A7)", () => {
  show(<NotFoundPage />, "/invoices");
  expect(screen.getByRole("heading", { name: "We couldn't find that page" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Go to the dashboard" }).getAttribute("href")).toBe("/");
  expect(document.title).toBe("Page not found | Accountable");
});
