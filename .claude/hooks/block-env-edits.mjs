// Stops the coding agent from editing .env, which holds the user's own secrets.
// There are too many ways for a shell command to write a file, so any command that names .env is stopped.
import path from "node:path";
import { json } from "node:stream/consumers";

// Not process.env, .env.example or .envrc
const envFileName = /(?<![\w.])\.env(?![\w.-])/i;

const { tool_input: toolInput } = await json(process.stdin);
const { file_path: filePath = "", command = "" } = toolInput;

if (path.basename(filePath).toLowerCase() === ".env" || envFileName.test(command)) {
  console.error(
    "Blocked: only the user edits .env, and no shell command may name it. Tell the user what to change, and don't look for another way to do it.",
  );
  process.exit(2);
}
