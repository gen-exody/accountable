import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal, StageName } from "@/api/types";
import { DealForm } from "@/components/DealForm";
import { refusal, show } from "@/test-app";
import { aDeal } from "@/test-data";

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
});
afterEach(() => {
  vi.useRealTimers();
});

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const problemWith = (label: string) =>
  document.getElementById(field(label).getAttribute("aria-describedby") ?? "")?.textContent;

async function open(deal?: Deal, answers: Record<string, unknown> = {}, stage?: StageName) {
  const onClose = vi.fn();
  const shown = show(<DealForm deal={deal} stage={stage} onClose={onClose} />, "/deals", answers);
  await screen.findByRole("dialog");
  return { ...shown, onClose };
}

async function pick(stage: string) {
  field("Stage").focus();
  await user.keyboard("{Enter}");
  await user.click(await screen.findByRole("option", { name: stage }));
}

const press = (name: string) => user.click(screen.getByRole("button", { name }));

describe("a new deal", () => {
  it("starts as New, at its usual probability", async () => {
    await open();
    expect(field("Stage").textContent).toBe("New");
    expect(field("Probability (%)").value).toBe("10");
    expect(field("Expected close date").value).toBe("");
  });

  it("starts at the pipeline column it was added from (P6)", async () => {
    await open(undefined, {}, "Won");
    expect(field("Stage").textContent).toBe("Won");
    expect(field("Probability (%)").value).toBe("100");
    expect(field("Close date").value).toBe("2026-12-28");
  });

  it("sends every field", async () => {
    const { sent, onClose } = await open(undefined, { "POST /deals": aDeal() });
    await user.type(field("Name"), " Dock cameras ");
    await user.type(field("Value (US$)"), "19,600.50");
    await user.type(field("Expected close date"), "2027-01-06");
    await press("Add deal");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent).toEqual([
      {
        method: "POST",
        path: "/deals",
        body: {
          name: "Dock cameras",
          value_cents: 1_960_050,
          stage: "New",
          probability: 10,
          close_date: "2027-01-06",
          organization_id: null,
          main_contact_id: null,
        },
      },
    ]);
  });
});

describe("picking a stage", () => {
  it("changes the probability, the date and its label (D2 to D5)", async () => {
    await open(aDeal({ probability: 40 }));
    await pick("Proposal");
    expect(field("Probability (%)").value).toBe("50");
    expect(field("Expected close date").value).toBe("2027-01-06");

    await pick("Won");
    expect(field("Probability (%)").value).toBe("100");
    expect(field("Close date").value).toBe("2026-12-28");
    expect(screen.queryByLabelText("Expected close date")).toBeNull();

    await pick("Negotiation");
    expect(field("Probability (%)").value).toBe("75");
    expect(field("Expected close date").value).toBe("2027-01-06");

    // Back where it started, with the probability that was set by hand
    await pick("New");
    expect(field("Probability (%)").value).toBe("40");
  });

  it("locks the probability for Won and Lost only (D3)", async () => {
    await open(aDeal());
    for (const [stage, probability, locked] of [
      ["Won", "100", true],
      ["Lost", "0", true],
      ["Proposal", "50", false],
    ] as const) {
      await pick(stage);
      expect(field("Probability (%)").value).toBe(probability);
      expect(field("Probability (%)").readOnly).toBe(locked);
    }
  });

  it("shows that a reopened deal is late, when its old date has passed (D5, D8)", async () => {
    await open(aDeal({ stage: "Won", probability: 100, close_date: "2026-12-20", expected_close_date: "2026-12-11" }));
    expect(screen.queryByText("Late")).toBeNull();
    await pick("Negotiation");
    expect(field("Expected close date").value).toBe("2026-12-11");
    expect(screen.getByText("Late")).toBeTruthy();
  });

  it("can be followed by another probability, and both are sent (D2)", async () => {
    const { sent } = await open(aDeal(), { "PATCH /deals/1": aDeal() });
    await pick("Proposal");
    await user.clear(field("Probability (%)"));
    await user.type(field("Probability (%)"), "65");
    await press("Save");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ stage: "Proposal", probability: 65, close_date: "2027-01-06" });
  });
});

describe("saving an edit", () => {
  it("sends only what changed", async () => {
    const { sent } = await open(aDeal(), { "PATCH /deals/1": aDeal() });
    await user.clear(field("Name"));
    await user.type(field("Name"), "Dock lights");
    await press("Save");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ name: "Dock lights" });
  });

  it("shows what the backend refused beside its field, and keeps what was typed (A3)", async () => {
    const message = "A closed deal's close date can't be later than today.";
    const { onClose } = await open(aDeal(), { "PATCH /deals/1": refusal(message, { close_date: message }) });
    await user.clear(field("Name"));
    await user.type(field("Name"), "Dock lights");
    await press("Save");
    await waitFor(() => expect(problemWith("Expected close date")).toBe(message));
    expect(field("Expected close date").getAttribute("aria-invalid")).toBe("true");
    expect(field("Name").value).toBe("Dock lights");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("puts a problem with the value beside the value, which has another name in the API", async () => {
    await open(aDeal(), { "PATCH /deals/1": refusal("Too much.", { value_cents: "Too much." }) });
    await press("Save");
    await waitFor(() => expect(problemWith("Value (US$)")).toBe("Too much."));
  });

  it("checks the fields before sending anything", async () => {
    const { sent } = await open(aDeal());
    await user.clear(field("Name"));
    await user.clear(field("Value (US$)"));
    await press("Save");
    await waitFor(() => expect(problemWith("Name")).toBe("Enter a name."));
    expect(problemWith("Value (US$)")).toBe("Enter an amount, such as 12,500 or 12,500.50.");
    expect(sent).toEqual([]);
  });
});
