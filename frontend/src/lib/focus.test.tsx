import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { FormDialog } from "@/components/FormDialog";

/** A page with a row that opens a dialog. Saving takes the row away. */
function TestPage({ startsOpen = false }: { startsOpen?: boolean }) {
  const [isOpen, setOpen] = useState(startsOpen);
  const [hasRow, setHasRow] = useState(true);
  return (
    <main>
      {hasRow && <button onClick={() => setOpen(true)}>Edit Dock cameras</button>}
      {isOpen && (
        <FormDialog
          title="Edit deal"
          action="Save"
          isSaving={false}
          onClose={() => setOpen(false)}
          onSubmit={(event) => {
            event.preventDefault();
            setHasRow(false);
            setOpen(false);
          }}
        />
      )}
    </main>
  );
}

describe("when a dialog closes, the keyboard (A8)", () => {
  it("is back where it was", async () => {
    const user = userEvent.setup();
    render(<TestPage />);
    const opener = screen.getByRole("button", { name: "Edit Dock cameras" });
    await user.click(opener);
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("is at the start of the page when the row it was on is gone", async () => {
    const user = userEvent.setup();
    render(<TestPage />);
    await user.click(screen.getByRole("button", { name: "Edit Dock cameras" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });

  it("is at the start of the page when it wasn't anywhere", async () => {
    const user = userEvent.setup();
    render(<TestPage startsOpen />);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
