import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { DoneButton } from "@/components/DoneButton";
import { Toaster } from "@/components/ui/sonner";
import { show } from "@/test-app";
import { anActivity } from "@/test-data";

const followUp = anActivity({ follow_up_date: "2027-01-04" });

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

const open = (done: boolean, answers: Record<string, unknown>) =>
  show(
    <>
      <DoneButton activity={{ ...followUp, done }} />
      <Toaster />
    </>,
    "/",
    answers,
  );
const tick = () => screen.getByRole("checkbox", { name: "Done: Greta wants a second quote." });
const isTicked = () => tick().getAttribute("aria-checked") === "true";

it.each([
  { done: false, message: "Follow-up marked done" },
  { done: true, message: "Follow-up marked not done" },
])("confirms the change with a short message: $message (T5, A4)", async ({ done, message }) => {
  const { sent } = open(done, { "PATCH /activities/1": { ...followUp, done: !done } });
  await user.click(tick());
  expect(await screen.findByText(message)).toBeTruthy();
  expect(sent).toEqual([{ method: "PATCH", path: "/activities/1", body: { done: !done } }]);
});

it("ticks at once, ignores more clicks while saving, and goes back when the save fails (A5)", async () => {
  open(false, {});
  let fail = () => {};
  const backend = vi.fn(() => new Promise<Response>((_, reject) => (fail = () => reject(new Error("Unreachable")))));
  vi.stubGlobal("fetch", backend);

  await user.click(tick());
  await waitFor(() => expect(isTicked()).toBe(true));
  await user.click(tick());
  expect(isTicked()).toBe(true);
  expect(backend).toHaveBeenCalledTimes(1);

  await act(async () => fail());
  expect(
    await screen.findByText("Accountable can't be reached. Check that it's still running, then try again."),
  ).toBeTruthy();
  expect(isTicked()).toBe(false);
});
