// Stops the coding agent from running Python or pip directly, because Python always goes through uv here.
import { json } from "node:stream/consumers";

// Only where a command starts, so `uv run python` and a search for the word are fine
const directPython = /(?:^|[;&|(\n])\s*(?:\w+=\S*\s+)*(?:python|pip)[\d.]*(?=[\s;]|$)/;

const { tool_input: toolInput } = await json(process.stdin);

if (directPython.test(toolInput.command ?? "")) {
  console.error(
    "Blocked: run Python with `uv run python`, and add packages with `uv add`. For a script that isn't part of this repo, use `uv run --no-project python`. To change a file, use your editing tool.",
  );
  process.exit(2);
}
