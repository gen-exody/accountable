import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import path from "node:path";
import { RESTART } from "./settings";

const isWindows = process.platform === "win32";

/** Starts a separate copy of the app with `npm run dev`, and waits until it says it's running. */
export async function startApp(): Promise<{ stop: () => Promise<void> }> {
  const app = spawn("npm", ["run", "dev"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: {
      ...process.env,
      ACCOUNTABLE_DB: RESTART.database,
      ACCOUNTABLE_API_PORT: String(RESTART.apiPort),
      ACCOUNTABLE_WEB_PORT: String(RESTART.webPort),
    },
    // Its own group of processes, so it can be stopped the way Ctrl+C stops it
    detached: !isWindows,
    shell: isWindows,
  });
  let output = "";
  app.stdout.on("data", (text) => {
    output += text;
  });
  app.stderr.on("data", (text) => {
    output += text;
  });
  const ended = new Promise<void>((resolve) => app.once("exit", () => resolve()));

  const deadline = Date.now() + 60_000;
  while (!output.includes(`Accountable is running. Open http://localhost:${RESTART.webPort}`)) {
    if (app.exitCode !== null || Date.now() > deadline) {
      interrupt(app);
      throw new Error(`The app didn't start:\n${output}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return {
    stop: async () => {
      interrupt(app);
      await ended;
    },
  };
}

function interrupt(app: ChildProcess) {
  if (app.exitCode !== null || app.pid === undefined) return;
  if (isWindows) spawnSync("taskkill", ["/pid", String(app.pid), "/T", "/F"]);
  else process.kill(-app.pid, "SIGINT");
}
