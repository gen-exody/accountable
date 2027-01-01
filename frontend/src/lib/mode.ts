export type Mode = "light" | "dark";

/** The name the choice is stored under. The script in `index.html` reads it too, before the page is drawn. */
const STORED_AS = "accountable-mode";

export const currentMode = (): Mode => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/** Switches the whole page to the other mode, and remembers it in this browser (A10). */
export function switchMode(): Mode {
  const mode = currentMode() === "dark" ? "light" : "dark";
  document.documentElement.classList.toggle("dark", mode === "dark");
  try {
    localStorage.setItem(STORED_AS, mode);
  } catch {
    // The browser may refuse to store anything. The page has already changed, and only isn't remembered.
  }
  return mode;
}
