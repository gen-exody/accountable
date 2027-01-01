import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { currentMode, switchMode } from "@/lib/mode";

const isPageDark = () => document.documentElement.classList.contains("dark");
const stored = () => Object.values({ ...localStorage });

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});
afterEach(() => vi.unstubAllGlobals());

describe("the mode (A10)", () => {
  it("is light when nothing is stored", () => {
    expect(currentMode()).toBe("light");
  });

  it("changes the page and stores the choice, in both directions", () => {
    expect(switchMode()).toBe("dark");
    expect([currentMode(), isPageDark(), stored()]).toEqual(["dark", true, ["dark"]]);
    expect(switchMode()).toBe("light");
    expect([currentMode(), isPageDark(), stored()]).toEqual(["light", false, ["light"]]);
  });

  it("still changes the page when the browser refuses to store the choice", () => {
    const setItem = vi.fn(() => {
      throw new DOMException("Storage is blocked", "SecurityError");
    });
    vi.stubGlobal("localStorage", { setItem });
    expect(switchMode()).toBe("dark");
    expect(isPageDark()).toBe(true);
    expect(setItem).toHaveBeenCalledOnce();
  });
});
