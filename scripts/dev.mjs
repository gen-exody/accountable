// What `npm run dev` runs: checks the computer, installs what's missing and starts both parts of the app.
// Uses only Node's own modules until the packages are installed.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { connect, createServer } from "node:net";
import path from "node:path";
import { Writable } from "node:stream";

const root = path.resolve(import.meta.dirname, "..");
const lockFile = path.join(root, "package-lock.json");
const installedLock = path.join(root, "node_modules", ".accountable-lock");
const apiPort = process.env.ACCOUNTABLE_API_PORT ?? "8000";
const webPort = process.env.ACCOUNTABLE_WEB_PORT ?? "5173";

// Another Python environment that happens to be active in the shell isn't ours
delete process.env.VIRTUAL_ENV;

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(command, args, options = {}) {
  return spawnSync(command, args, { cwd: root, stdio: "inherit", ...options });
}

function checkTools() {
  if (Number(process.versions.node.split(".")[0]) < 24) {
    stop(
      `Accountable needs Node.js 24 or later, and this is ${process.version}. Install the current version from https://nodejs.org and try again.`,
    );
  }
  if (run("uv", ["--version"], { stdio: "ignore" }).status !== 0) {
    stop(
      "Accountable needs uv, which runs its Python part. Install it from https://docs.astral.sh/uv/getting-started/installation/, open a new terminal and try again.",
    );
  }
}

const lockHash = () => createHash("sha256").update(readFileSync(lockFile)).digest("hex");

function installPackages() {
  const installed = existsSync(installedLock) && readFileSync(installedLock, "utf8") === lockHash();
  if (!installed) {
    console.log("Installing the packages. This takes a minute or two the first time.");
    // Under `npm run`, npm says where it is. Running it with Node works the same on every system.
    const npm = process.env.npm_execpath;
    const args = ["install", "--no-fund", "--no-audit"];
    const result = npm?.endsWith(".js")
      ? run(process.execPath, [npm, ...args])
      : run("npm", args, { shell: process.platform === "win32" });
    if (result.status !== 0)
      stop(
        "The packages couldn't be installed. The first start needs the internet. Check the connection and try again.",
      );
    writeFileSync(installedLock, lockHash());
  }
  if (run("uv", ["sync", "--quiet"]).status !== 0) {
    stop(
      "The Python packages couldn't be installed. The first start needs the internet. Check the connection and try again.",
    );
  }
}

/** Whether nothing is using the port: nobody answers on it, and we can listen on it ourselves. */
async function isFree(port) {
  const answered = await new Promise((resolve) => {
    const socket = connect({ port: Number(port), host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
  if (answered) return false;
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen({ port: Number(port), host: "127.0.0.1" }, () => server.close(() => resolve(true)));
  });
}

async function checkPorts() {
  for (const [port, setting] of [
    [webPort, "ACCOUNTABLE_WEB_PORT"],
    [apiPort, "ACCOUNTABLE_API_PORT"],
  ]) {
    if (!(await isFree(port))) {
      stop(
        `Port ${port} is already in use. Accountable may be running in another window. If something else is using the port, set ${setting} to a different number and try again.`,
      );
    }
  }
}

async function answers(url) {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(2000) })).ok;
  } catch {
    return false;
  }
}

/** Prints the address once the page and the API both answer. */
async function announce() {
  for (const address of [`http://127.0.0.1:${apiPort}/api/stages`, `http://127.0.0.1:${webPort}/`]) {
    while (!(await answers(address))) await new Promise((resolve) => setTimeout(resolve, 150));
  }
  console.log(`\nAccountable is running. Open http://localhost:${webPort}\nPress Ctrl+C to stop it.\n`);
}

async function start() {
  const { concurrently } = await import("concurrently");
  const vite = path.join(root, "node_modules", "vite", "bin", "vite.js");
  const config = path.join(root, "frontend", "vite.config.ts");
  let stopping = false;
  // Once the user stops the app, how each part ended is of no interest
  const outputStream = new Writable({
    write(chunk, _encoding, done) {
      if (!stopping) process.stdout.write(chunk);
      done();
    },
  });
  const { result } = concurrently(
    [
      {
        name: "backend",
        command: `uv run --no-sync python -I -m uvicorn accountable.main:app --host 127.0.0.1 --port ${apiPort} --log-level warning --timeout-graceful-shutdown 2`,
      },
      {
        name: "frontend",
        command: `"${process.execPath}" "${vite}" --config "${config}" --logLevel warn --clearScreen false`,
      },
    ].map((command) => ({ ...command, cwd: root })),
    { killOthersOn: ["success", "failure"], prefix: "name", prefixColors: ["yellow", "cyan"], outputStream },
  );

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
    process.on(signal, () => {
      stopping = true;
    });
  announce();
  try {
    await result;
  } catch {
    if (!stopping) stop("Accountable has stopped, because one of its parts stopped. The messages above say why.");
  }
  process.exit(0);
}

checkTools();
installPackages();
await checkPorts();
await start();
