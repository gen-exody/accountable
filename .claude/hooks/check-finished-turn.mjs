// Runs the quick checks when the coding agent finishes a turn, and sends any failure back for it to fix.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { json } from "node:stream/consumers";

const root = path.resolve(import.meta.dirname, "../..");
const maxReportLength = 10_000;

/** Leaves out the checks that passed. `concurrently` starts each line with the check's name. */
function describeFailure(output) {
  const failedChecks = [...output.matchAll(/^\[(.+?)\] .* exited with code (?!0$)/gm)].map(([, name]) => name);
  if (failedChecks.length === 0) return output;
  const failedLines = output.split("\n").filter((line) => failedChecks.some((name) => line.startsWith(`[${name}]`)));
  return [`Failed: ${failedChecks.join(", ")}`, failedLines.join("\n").slice(-maxReportLength)].join("\n\n");
}

const { stop_hook_active: alreadySentBack } = await json(process.stdin);
// Once a turn is enough: a check that the agent can't fix would keep it going forever
if (alreadySentBack) process.exit(0);

const { status, stdout, stderr } = spawnSync("npm", ["run", "check:quick"], {
  cwd: root,
  encoding: "utf8",
  maxBuffer: Infinity,
  shell: process.platform === "win32",
});

if (status !== 0) {
  console.error(
    `npm run check:quick failed. Fix the code, not the check, then run it again yourself, because this hook won't stop you a second time. If you can't fix it, tell the user what still fails.\n\n${describeFailure(stdout + stderr)}`,
  );
  process.exit(2);
}
