import { useState } from "react";

/**
 * For a dialog that isn't opened by a button of its own: when it closes, the keyboard is back where it was. When that's
 * gone, such as a deleted row, it's at the start of the page.
 */
export function useReturnFocus() {
  const [opener] = useState(() => document.activeElement);
  return (event: Event) => {
    event.preventDefault();
    if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) return opener.focus();
    const main = document.querySelector("main");
    main?.setAttribute("tabindex", "-1");
    main?.focus({ preventScroll: true });
  };
}
