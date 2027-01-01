import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppShell } from "@/components/AppShell";
import { show } from "@/test-app";

const open = (address: string) =>
  show(
    <Routes>
      <Route element={<AppShell />}>
        <Route path="*" element={<main>The page</main>} />
      </Route>
    </Routes>,
    address,
  );

const links = () => within(screen.getByRole("navigation", { name: "Sections" })).getAllByRole("link");
const current = () => links().flatMap((link) => (link.getAttribute("aria-current") === "page" ? link.textContent : []));

describe("the navigation (A1)", () => {
  it("has the five sections in order, beside the page", () => {
    open("/");
    expect(links().map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Dashboard", "/"],
      ["Organizations", "/organizations"],
      ["Contacts", "/contacts"],
      ["Deals", "/deals"],
      ["Pipeline", "/pipeline"],
    ]);
    expect(screen.getByRole("main").textContent).toBe("The page");
  });

  it.each([
    ["/", ["Dashboard"]],
    ["/contacts", ["Contacts"]],
    ["/deals/7", ["Deals"]],
    ["/invoices", []],
  ])("marks the current section at %s", (address, sections) => {
    open(address);
    expect(current()).toEqual(sections);
  });

  it("goes to a section and marks it", async () => {
    const { router } = open("/");
    await userEvent.click(screen.getByRole("link", { name: "Pipeline" }));
    expect(router.state.location.pathname).toBe("/pipeline");
    expect(current()).toEqual(["Pipeline"]);
  });
});

describe("the button that switches the mode (A10)", () => {
  beforeEach(() => document.documentElement.classList.remove("dark"));
  const button = () => screen.getByRole("button", { name: /mode$/ });

  it("names the mode it switches to, before and after a click", async () => {
    open("/");
    expect(button().textContent).toBe("Dark mode");
    await userEvent.click(button());
    expect(button().textContent).toBe("Light mode");
    await userEvent.click(button());
    expect(button().textContent).toBe("Dark mode");
  });

  it("says Light mode from the start on a page that opens in dark mode", () => {
    document.documentElement.classList.add("dark");
    open("/");
    expect(button().textContent).toBe("Light mode");
  });
});
