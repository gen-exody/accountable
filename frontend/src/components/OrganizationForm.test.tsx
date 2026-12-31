import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Organization } from "@/api/types";
import { OrganizationForm } from "@/components/OrganizationForm";
import { refusal, show } from "@/test-app";
import { anOrganization } from "@/test-data";

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
/** Everything that's read out with a field: "Optional" and what's wrong with it. */
const descriptionOf = (label: string) =>
  (field(label).getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");

async function open(organization?: Organization, answers: Record<string, unknown> = {}) {
  const onClose = vi.fn();
  const form = <OrganizationForm organization={organization} onClose={onClose} />;
  const shown = show(form, "/organizations", answers);
  await screen.findByRole("dialog", { name: organization ? "Edit organization" : "Add organization" });
  return { ...shown, onClose };
}

const press = (name: string) => user.click(screen.getByRole("button", { name }));
async function retype(label: string, text: string) {
  await user.clear(field(label));
  if (text) await user.type(field(label), text);
}

describe("a new organization", () => {
  it("sends every field, without the spaces around them", async () => {
    const { sent, onClose } = await open(undefined, { "POST /organizations": anOrganization() });
    await user.type(field("Name"), " Tidewater Marine ");
    // Without https://, which the backend adds (O2)
    await user.type(field("Website"), "tidewatermarine.example.com");
    await user.type(field("Industry"), "Shipping");
    await user.type(field("Notes"), "Prefers email.{Enter}Closed on Fridays.");
    await press("Add organization");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      {
        method: "POST",
        path: "/organizations",
        body: {
          name: "Tidewater Marine",
          website: "tidewatermarine.example.com",
          industry: "Shipping",
          notes: "Prefers email.\nClosed on Fridays.",
        },
      },
    ]);
  });

  it("needs a name, and nothing else", async () => {
    const { sent } = await open(undefined, { "POST /organizations": anOrganization() });
    await press("Add organization");
    await waitFor(() => expect(descriptionOf("Name")).toBe("Enter a name."));
    expect(sent).toEqual([]);

    await user.type(field("Name"), "Tidewater Marine");
    await press("Add organization");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ name: "Tidewater Marine", website: null, industry: null, notes: null });
  });
});

describe("saving an edit", () => {
  it("sends only what changed, and an emptied field as nothing", async () => {
    const { sent, onClose } = await open(anOrganization(), { "PATCH /organizations/1": anOrganization() });
    expect(field("Website").value).toBe("https://tidewatermarine.example.com");
    await retype("Industry", "");
    await retype("Notes", "Prefers email");
    await press("Save");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      { method: "PATCH", path: "/organizations/1", body: { industry: null, notes: "Prefers email" } },
    ]);
  });

  it("shows what the backend refused beside its field, and keeps what was typed (A3, O2)", async () => {
    const message = "Enter a web address, such as harborfoods.com.";
    const { onClose } = await open(anOrganization(), {
      "PATCH /organizations/1": refusal(message, { website: message }),
    });
    await retype("Name", "Tidewater");
    await retype("Website", "mailto:tidewater");
    await press("Save");
    await waitFor(() => expect(descriptionOf("Website")).toBe(`Optional ${message}`));
    expect(field("Website").getAttribute("aria-invalid")).toBe("true");
    expect(field("Website").value).toBe("mailto:tidewater");
    expect(field("Name").value).toBe("Tidewater");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stays open when the backend can't be reached, with what was typed (A5)", async () => {
    const { onClose } = await open(anOrganization(), { "PATCH /organizations/1": { status: 502, body: null } });
    await retype("Name", "Tidewater");
    await press("Save");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Accountable can't be reached. Check that it's still running, then try again.",
    );
    expect(field("Name").value).toBe("Tidewater");
    expect(onClose).not.toHaveBeenCalled();
  });
});
