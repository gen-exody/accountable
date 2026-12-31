import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OrganizationForm } from "@/components/OrganizationForm";
import { refusal, show } from "@/test-app";
import { anOrganization } from "@/test-data";

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const problemWith = (label: string) =>
  document.getElementById(field(label).getAttribute("aria-describedby")?.split(" ").at(-1) ?? "")?.textContent;

/** Edits an organization's name and saves it, which the backend answers with a problem. */
async function saveWith(answer: unknown) {
  const onClose = vi.fn();
  const form = <OrganizationForm organization={anOrganization()} onClose={onClose} />;
  const { sent } = show(form, "/organizations", { "PATCH /organizations/1": answer });
  const user = userEvent.setup();
  await user.clear(field("Name"));
  await user.type(field("Name"), "Tidewater Boats");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  return onClose;
}

describe("when the backend refuses a form (A3)", () => {
  it("each problem is beside its field, with the keyboard in the first", async () => {
    await saveWith(refusal("Too long.", { website: "Enter a web address.", industry: "Too long." }));
    await waitFor(() => expect(problemWith("Website")).toBe("Enter a web address."));
    expect(problemWith("Industry")).toBe("Too long.");
    expect(document.activeElement).toBe(field("Website"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a problem beside a field doesn't hide one with something that isn't in the form", async () => {
    const problems = { website: "Enter a web address.", contact_count: "This can't be set." };
    await saveWith(refusal("Enter a web address. This can't be set.", problems));
    await waitFor(() => expect(problemWith("Website")).toBe("Enter a web address."));
    expect(screen.getByRole("alert").textContent).toBe("This can't be set.");
  });

  it("a problem with something that isn't in the form is below the fields", async () => {
    await saveWith(refusal("This can't be set.", { contact_count: "This can't be set." }));
    expect((await screen.findByRole("alert")).textContent).toBe("This can't be set.");
  });
});

it("says so when the backend can't be reached, and keeps the form open with what was typed (A3, A5)", async () => {
  const onClose = await saveWith({ status: 502, body: null });
  const problem = "Accountable can't be reached. Check that it's still running, then try again.";
  expect((await screen.findByRole("alert")).textContent).toBe(problem);
  expect(field("Name").value).toBe("Tidewater Boats");
  expect(onClose).not.toHaveBeenCalled();
});
