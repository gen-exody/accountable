import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Contact } from "@/api/types";
import { ContactForm } from "@/components/ContactForm";
import { refusal, show } from "@/test-app";
import { aContact, anOrganization } from "@/test-data";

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

async function open(contact?: Contact, answers: Record<string, unknown> = {}) {
  const onClose = vi.fn();
  const shown = show(<ContactForm contact={contact} onClose={onClose} />, "/contacts", {
    "GET /organizations": [anOrganization(), anOrganization({ id: 2, name: "Harbor Foods" })],
    ...answers,
  });
  await screen.findByRole("dialog", { name: contact ? "Edit contact" : "Add contact" });
  return { ...shown, onClose };
}

const press = (name: string) => user.click(screen.getByRole("button", { name }));
async function retype(label: string, text: string) {
  await user.clear(field(label));
  if (text) await user.type(field(label), text);
}
async function pick(label: string, option: string) {
  field(label).focus();
  await user.keyboard("{Enter}");
  await user.click(await screen.findByRole("option", { name: option }));
}

describe("a new contact", () => {
  it("sends every field, without the spaces around them", async () => {
    const { sent, onClose } = await open(undefined, { "POST /contacts": aContact() });
    await user.type(field("Name"), " Greta Olsen ");
    await user.type(field("Email"), "greta.olsen@example.com");
    await user.type(field("Phone"), "(206) 555-0110");
    await user.type(field("Job title"), "Harbor manager");
    await pick("Status", "Qualified");
    await pick("Organization", "Harbor Foods");
    await press("Add contact");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      {
        method: "POST",
        path: "/contacts",
        body: {
          name: "Greta Olsen",
          email: "greta.olsen@example.com",
          phone: "(206) 555-0110",
          job_title: "Harbor manager",
          status: "Qualified",
          organization_id: 2,
        },
      },
    ]);
  });

  it("needs only a name, and starts as a lead", async () => {
    const { sent } = await open(undefined, { "POST /contacts": aContact() });
    await user.type(field("Name"), "Greta Olsen{Enter}");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({
      name: "Greta Olsen",
      email: null,
      phone: null,
      job_title: null,
      status: "Lead",
      organization_id: null,
    });
  });

  it("checks the fields before sending anything", async () => {
    const { sent } = await open();
    await user.type(field("Email"), "greta");
    await press("Add contact");
    await waitFor(() => expect(descriptionOf("Name")).toBe("Enter a name."));
    expect(descriptionOf("Email")).toBe("Optional Enter an email address, such as name@example.com.");
    expect(sent).toEqual([]);
  });
});

describe("saving an edit", () => {
  it("sends only what changed, and an emptied field as nothing", async () => {
    const { sent, onClose } = await open(aContact(), { "PATCH /contacts/1": aContact() });
    expect(field("Job title").value).toBe("Harbor manager");
    await retype("Job title", "Harbor master");
    await retype("Phone", "");
    await press("Save");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([{ method: "PATCH", path: "/contacts/1", body: { job_title: "Harbor master", phone: null } }]);
  });

  it("shows what the backend refused beside its field, and keeps what was typed (A3)", async () => {
    const message = "That organization has been deleted. Pick another one.";
    const { onClose } = await open(aContact(), {
      "PATCH /contacts/1": refusal(message, { organization_id: message }),
    });
    await retype("Name", "Greta Berg");
    await pick("Organization", "Harbor Foods");
    await press("Save");
    await waitFor(() => expect(descriptionOf("Organization")).toBe(`Optional ${message}`));
    expect(field("Organization").getAttribute("aria-invalid")).toBe("true");
    expect(field("Organization").textContent).toBe("Harbor Foods");
    expect(field("Name").value).toBe("Greta Berg");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stays open when the backend can't be reached, and can be saved again (A5)", async () => {
    const answer: { status: number; body: unknown } = { status: 502, body: null };
    const { sent, onClose } = await open(aContact(), { "PATCH /contacts/1": answer });
    await retype("Name", "Greta Berg");
    await press("Save");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Accountable can't be reached. Check that it's still running, then try again.",
    );
    expect(field("Name").value).toBe("Greta Berg");
    expect(onClose).not.toHaveBeenCalled();

    Object.assign(answer, { status: 200, body: aContact({ name: "Greta Berg" }) });
    await press("Save");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent.at(-1)?.body).toEqual({ name: "Greta Berg" });
  });
});

it("closes without sending anything on Cancel", async () => {
  const { sent, onClose } = await open(aContact());
  await retype("Name", "Greta Berg");
  await press("Cancel");
  expect(onClose).toHaveBeenCalled();
  expect(sent).toEqual([]);
});

it("stays open after a click beside it, and closes on Escape (A3)", async () => {
  const { onClose } = await open(aContact());
  await retype("Name", "Greta");
  fireEvent.pointerDown(document.body);
  fireEvent.click(document.body);
  await user.type(field("Name"), " Berg");
  expect(field("Name").value).toBe("Greta Berg");
  expect(onClose).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  expect(onClose).toHaveBeenCalled();
});
