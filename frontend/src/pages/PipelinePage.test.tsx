import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "@/api/client";
import type { Deal } from "@/api/types";
import { Toaster } from "@/components/ui/sonner";
import { PipelinePage } from "@/pages/PipelinePage";
import { refusal, show } from "@/test-app";
import { aDeal, STAGES } from "@/test-data";

const DEALS = [
  // Not in the order of the board
  aDeal({ id: 2, name: "Phone system", organization_name: null, value_cents: 800_000, probability: 40, position: 1 }),
  aDeal({ id: 1, name: "Dock cameras" }),
  aDeal({
    id: 3,
    name: "Barn sensors",
    organization_name: "Fieldstone Farms",
    stage: "Qualified",
    value_cents: 2_775_050,
    probability: 25,
    close_date: "2026-12-22",
    expected_close_date: "2026-12-22",
    is_late: true,
  }),
  aDeal({
    id: 4,
    name: "Guest Wi-Fi",
    stage: "Won",
    value_cents: 500_000,
    probability: 100,
    close_date: "2026-12-10",
    expected_close_date: "2026-12-15",
  }),
];

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 10) });
  user = userEvent.setup();
  layOutBoard();
});
afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** The drag and drop measures the page, and happy-dom has no layout. This puts the columns side by side. */
function layOutBoard() {
  // Without a doctype the library warns that it may measure wrong
  if (!document.doctype) document.prepend(document.implementation.createDocumentType("html", "", ""));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1200);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const column = this.closest("section");
    if (!column) return new DOMRect(0, 0, 1200, 800);
    const left = 200 * STAGES.findIndex(({ name }) => name === column.getAttribute("aria-label"));
    const place = [...column.querySelectorAll("a")].findIndex((link) => link.contains(this));
    return place < 0 ? new DOMRect(left, 100, 190, 700) : new DOMRect(left, 100 + 90 * place, 190, 90);
  });
}

const column = (stage: string) => screen.getByRole("region", { name: stage });
const card = (name: string) => screen.getByRole("link", { name: new RegExp(`^${name}`) });
const cardsIn = (stage: string) =>
  within(column(stage))
    .queryAllByRole("link")
    .map((link) => link.firstChild?.textContent);
/** A column's number of deals, total value and expected revenue. */
const figuresOf = (stage: string) =>
  ["count", "value", "expected"].map((figure) => within(column(stage)).getByTestId(figure).textContent);
/** The total value and expected revenue at the top of the board. */
const totals = () => ["open-pipeline", "expected-revenue"].map((figure) => screen.getByTestId(figure).textContent);
const messages = () =>
  within(screen.getByRole("region", { name: /Notifications/ }))
    .queryAllByRole("listitem")
    .map((message) => message.textContent);

/** Shows the pipeline. What the backend has is in savedBoard, which a test can change. */
function showPipeline(answers: Record<string, unknown> = {}, deals: Deal[] = DEALS) {
  const savedBoard: { status: number; body: Deal[] | null } = { status: 200, body: deals };
  const shown = show(
    <>
      <PipelinePage />
      <Toaster />
    </>,
    "/pipeline",
    { "GET /deals": savedBoard, ...answers },
  );
  return { ...shown, savedBoard };
}

async function open(...pipeline: Parameters<typeof showPipeline>) {
  const shown = showPipeline(...pipeline);
  await screen.findByRole("region", { name: "New" });
  return shown;
}

/** Holds back every save. Returns the ones that are waiting for an answer: calling one lets it go. */
function holdSaves() {
  const answer = fetch;
  const held: (() => void)[] = [];
  vi.stubGlobal("fetch", async (...request: Parameters<typeof fetch>) => {
    if (request[1]?.method === "POST") await new Promise<void>((letGo) => held.push(letGo));
    return answer(...request);
  });
  return held;
}

// The drag and drop looks at the key codes, which user-event doesn't send
const KEY_CODES = { Space: 32, Escape: 27, Left: 37, Up: 38, Right: 39, Down: 40 };
type Key = keyof typeof KEY_CODES;

function press(name: string, ...keys: Key[]) {
  card(name).focus();
  for (const key of keys) fireEvent.keyDown(card(name), { keyCode: KEY_CODES[key] });
}

/** Ends the short animation after a drop, if there is one. happy-dom has no animations, and no event for their end. */
const land = (name: string) =>
  fireEvent(card(name), Object.assign(new Event("transitionend", { bubbles: true }), { propertyName: "transform" }));

/** Lifts a card, moves it with the arrow keys and drops it (A8). */
function move(name: string, ...arrows: Key[]) {
  press(name, "Space", ...arrows, "Space");
  land(name);
}

const UNREACHABLE = "Accountable can't be reached. Check that it's still running, then try again.";
const NO_ANSWER = { status: 502, body: null };

describe("the board", () => {
  it("has a column for each stage, with its cards in their saved order (P1)", async () => {
    await open();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]);
    expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]);
    expect(cardsIn("Qualified")).toEqual(["Barn sensors"]);
    expect(cardsIn("Proposal")).toEqual([]);
  });

  it("shows on a card what its deal is, and whether it's late (P1, D8)", async () => {
    await open();
    expect(card("Barn sensors").textContent).toBe("Barn sensorsFieldstone Farms$27,750.50Late25%Dec 22, 2026");
    expect(card("Phone system").textContent).toBe("Phone system$8,00040%Jan 6, 2027");
  });

  it("adds up each column, and only the open deals at the top (P4)", async () => {
    await open();
    expect(figuresOf("New")).toEqual(["2", "$27,600", "$5,160"]);
    expect(figuresOf("Proposal")).toEqual(["0", "$0", "$0"]);
    expect(figuresOf("Won")).toEqual(["1", "$5,000", "$5,000"]);
    expect(totals()).toEqual(["$55,350.50", "$12,098"]);
  });

  it("opens a deal with a click or with Enter (P1, A8)", async () => {
    const { router } = await open();
    await user.click(card("Dock cameras"));
    expect(router.state.location.pathname).toBe("/deals/1");
    card("Barn sensors").focus();
    await user.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/deals/3");
  });

  it("adds a deal at the stage of the column, and shows it there (P6, A8)", async () => {
    const added = aDeal({ id: 5, name: "Rack rental", stage: "Proposal", probability: 50 });
    const { sent, savedBoard } = await open({ "POST /deals": added });
    const addToProposal = screen.getByRole("button", { name: "Add a deal to Proposal" });
    await user.click(addToProposal);
    await screen.findByRole("dialog", { name: "Add deal" });
    await user.type(screen.getByLabelText("Name"), "Rack rental");
    await user.type(screen.getByLabelText("Value (US$)"), "19,600");
    await user.type(screen.getByLabelText("Expected close date"), "2027-01-06");
    savedBoard.body = [...DEALS, added];
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await waitFor(() => expect(cardsIn("Proposal")).toEqual(["Rack rental"]));
    expect(sent).toMatchObject([{ path: "/deals", body: { name: "Rack rental", stage: "Proposal", probability: 50 } }]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(addToProposal);
  });

  it("says what belongs there when there are no deals, and offers to add the first (A6)", async () => {
    await open({}, []);
    expect(screen.getByText("No deals yet. Add the first sale you're working on.")).toBeTruthy();
    expect(totals()).toEqual(["$0", "$0"]);
    expect(figuresOf("Lost")).toEqual(["0", "$0", "$0"]);
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await screen.findByRole("dialog", { name: "Add deal" });
    expect(screen.getByLabelText("Stage").textContent).toBe("New");
  });

  it.each(["GET /deals", "GET /stages"])("offers to try again when there's no answer to %s (A5)", async (request) => {
    const answer: { status: number; body: unknown } = { ...NO_ANSWER };
    showPipeline({ [request]: answer });
    expect((await screen.findByRole("alert")).textContent).toContain(UNREACHABLE);
    expect(screen.queryByRole("region", { name: "New" })).toBeNull();
    Object.assign(answer, { status: 200, body: request === "GET /deals" ? DEALS : STAGES });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("region", { name: "New" });
    expect(cardsIn("Qualified")).toEqual(["Barn sensors"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("moving a card", () => {
  it("changes the deal and every figure at once, before the backend answers (P3, P5, D9)", async () => {
    const { sent } = await open({ "POST /deals/1/move": DEALS[1] });
    const held = holdSaves();
    move("Dock cameras", "Right", "Right", "Right", "Right");
    expect(cardsIn("Won")).toEqual(["Dock cameras", "Guest Wi-Fi"]);
    expect(card("Dock cameras").textContent).toBe("Dock camerasTidewater Marine$19,600100%Dec 28, 2026");
    expect(figuresOf("New")).toEqual(["1", "$8,000", "$3,200"]);
    expect(figuresOf("Won")).toEqual(["2", "$24,600", "$24,600"]);
    expect(totals()).toEqual(["$35,750.50", "$10,138"]);
    expect(messages()).toEqual([]);

    await waitFor(() => expect(held).toHaveLength(1));
    held[0]();
    await screen.findByText("Dock cameras moved to Won");
    expect(sent).toEqual([{ method: "POST", path: "/deals/1/move", body: { stage: "Won", before_deal_id: 4 } }]);
  });

  it("brings a reopened deal's expected date back, late when it has passed (D5, D8, D9)", async () => {
    const { sent } = await open({ "POST /deals/4/move": DEALS[3] });
    move("Guest Wi-Fi", "Left", "Down");
    expect(card("Guest Wi-Fi").textContent).toBe("Guest Wi-FiTidewater Marine$5,000Late75%Dec 15, 2026");
    await waitFor(() => expect(sent).toMatchObject([{ body: { stage: "Negotiation", before_deal_id: null } }]));
  });

  it("changes only its place within its column, and shows no message (P2, P3, D3)", async () => {
    const { sent, savedBoard } = await open({ "POST /deals/2/move": DEALS[0] });
    const loadedAgain = aDeal({ id: 5, name: "Rack rental", stage: "Lost" });
    savedBoard.body = [{ ...DEALS[0], position: 0 }, { ...DEALS[1], position: 1 }, loadedAgain];
    move("Phone system", "Up");
    expect(cardsIn("New")).toEqual(["Phone system", "Dock cameras"]);
    expect(card("Phone system").textContent).toContain("40%");
    await screen.findByText("Rack rental");
    expect(sent).toEqual([{ method: "POST", path: "/deals/2/move", body: { stage: "New", before_deal_id: 1 } }]);
    expect(messages()).toEqual([]);
  });

  it("saves one move at a time, and shows the saved board after the last (P5)", async () => {
    const { sent, savedBoard } = await open({ "POST /deals/1/move": DEALS[1], "POST /deals/3/move": DEALS[2] });
    const held = holdSaves();
    const addedElsewhere = aDeal({ id: 5, name: "Rack rental", stage: "Lost" });
    savedBoard.body = [addedElsewhere];
    move("Dock cameras", "Right");
    move("Barn sensors", "Right");
    await waitFor(() => expect(held).toHaveLength(1));

    held[0]();
    await waitFor(() => expect(held).toHaveLength(2));
    expect(sent.map(({ path }) => path)).toEqual(["/deals/1/move"]);
    expect(cardsIn("Qualified")).toEqual(["Dock cameras"]);
    expect(cardsIn("Proposal")).toEqual(["Barn sensors"]);
    expect(cardsIn("Lost")).toEqual([]);

    held[1]();
    await waitFor(() => expect(cardsIn("Lost")).toEqual(["Rack rental"]));
    expect(sent.map(({ path }) => path)).toEqual(["/deals/1/move", "/deals/3/move"]);
    expect(cardsIn("Proposal")).toEqual([]);
  });

  it("puts the card back when it can't be saved, says why, and still saves the next move (A5)", async () => {
    const { savedBoard } = await open({
      "POST /deals/1/move": refusal("That deal is locked.", {}),
      "POST /deals/3/move": DEALS[2],
    });
    savedBoard.body = DEALS.map((deal) => (deal.id === 3 ? { ...deal, stage: "Proposal", probability: 50 } : deal));
    move("Dock cameras", "Right");
    move("Barn sensors", "Right");
    expect(cardsIn("New")).toEqual(["Phone system"]);
    await waitFor(() => expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]));
    expect(cardsIn("Proposal")).toEqual(["Barn sensors"]);
    expect(messages().sort()).toEqual([
      "Barn sensors moved to Proposal",
      "Dock cameras wasn't moved. That deal is locked.",
    ]);
  });

  it("keeps the moves that were saved when the board can't be loaded again, and says so (A5)", async () => {
    const { savedBoard } = await open({
      "POST /deals/1/move": { ...DEALS[1], stage: "Qualified", probability: 25, position: 0 },
      "POST /deals/3/move": refusal("That deal is locked.", {}),
    });
    Object.assign(savedBoard, NO_ANSWER);
    move("Dock cameras", "Right");
    move("Barn sensors", "Right");
    expect((await screen.findByRole("alert")).textContent).toContain("What you see may be out of date.");
    await waitFor(() => expect(cardsIn("Proposal")).toEqual([]));
    expect(cardsIn("New")).toEqual(["Phone system"]);
    expect(cardsIn("Qualified")).toEqual(["Dock cameras", "Barn sensors"]);
    expect(messages().sort()).toEqual([
      "Barn sensors wasn't moved. That deal is locked.",
      "Dock cameras moved to Qualified",
    ]);
  });

  it("goes back to the board it had when the backend has stopped, and says so (A5)", async () => {
    const { savedBoard } = await open({ "POST /deals/1/move": NO_ANSWER });
    Object.assign(savedBoard, NO_ANSWER);
    move("Dock cameras", "Right");
    expect(cardsIn("Qualified")).toHaveLength(2);
    const note = await screen.findByRole("alert");
    expect(note.textContent).toContain("What you see may be out of date.");
    expect(messages()).toEqual([`Dock cameras wasn't moved. ${UNREACHABLE}`]);
    await waitFor(() => expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]));
    expect(totals()).toEqual(["$55,350.50", "$12,098"]);
  });

  it("sends nothing when a card is put back, or dropped where it was", async () => {
    const { sent } = await open({ "POST /deals/1/move": DEALS[1], "POST /deals/3/move": DEALS[2] });
    press("Dock cameras", "Space", "Right", "Escape");
    land("Dock cameras");
    move("Dock cameras");
    move("Dock cameras", "Down", "Up");
    expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]);
    // The only one of these that's a move
    move("Barn sensors", "Left");
    await waitFor(() => expect(sent).not.toEqual([]));
    expect(sent.map(({ path }) => path)).toEqual(["/deals/3/move"]);
  });

  it("puts a card back that's dropped outside the board with the mouse, and sends nothing", async () => {
    const { sent } = await open({ "POST /deals/1/move": DEALS[1] });
    const nextFrame = () => new Promise(requestAnimationFrame);
    fireEvent.mouseDown(card("Dock cameras"), { button: 0, clientX: 50, clientY: 110 });
    // Lifts it, moves it over Qualified, and then below the board
    for (const place of [
      { clientX: 60, clientY: 110 },
      { clientX: 260, clientY: 110 },
      { clientX: 260, clientY: 2000 },
    ]) {
      fireEvent.mouseMove(window, place);
      await nextFrame();
    }
    fireEvent.mouseUp(window);
    land("Dock cameras");
    await nextFrame();
    expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]);
    expect(sent).toEqual([]);
  });

  describe("while a card is lifted, leaves it alone until it's put back", () => {
    const newerDeals = DEALS.map((deal) => ({ ...deal, value_cents: 100 }));

    /** Waits for the newer deals, and then checks that the lifted card doesn't show them until it's put back. */
    async function expectNewerDealsAfterwards() {
      await waitFor(() => expect(queryClient.getQueryData(["deals"])).toEqual(newerDeals));
      expect(card("Barn sensors").textContent).toContain("$27,750.50");
      press("Barn sensors", "Escape");
      land("Barn sensors");
      expect(card("Barn sensors").textContent).toContain("$1");
      expect(cardsIn("New")).toEqual(["Dock cameras", "Phone system"]);
    }

    it("when the window came back just before, which loads the board again", async () => {
      const { savedBoard } = await open();
      savedBoard.body = newerDeals;
      fireEvent(window, new Event("visibilitychange"));
      press("Barn sensors", "Space");
      await expectNewerDealsAfterwards();
    });

    it("when the last save is done in the meantime", async () => {
      const { savedBoard } = await open({ "POST /deals/1/move": DEALS[1] });
      const held = holdSaves();
      savedBoard.body = newerDeals;
      move("Dock cameras", "Right");
      press("Barn sensors", "Space");
      await waitFor(() => expect(held).toHaveLength(1));
      held[0]();
      await expectNewerDealsAfterwards();
    });
  });
});
