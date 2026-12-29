import path from "node:path";

/** The ports and database the tests use, never the real ones. Another number runs a second copy of the tests beside the first. */
export const COPY = Number(process.env.E2E_COPY ?? 0);

export const API_PORT = 8100 + COPY * 10;
export const WEB_PORT = 5273 + COPY * 10;
export const TMP = path.join(import.meta.dirname, "tmp", String(COPY));
export const DATABASE = path.join(TMP, "accountable.db");
export const REAL_DATABASE = path.resolve(import.meta.dirname, "..", "backend", "data", "accountable.db");

/** The separate copy of the app that the restart tests start and stop. */
export const RESTART = {
  apiPort: API_PORT + 1,
  webPort: WEB_PORT + 1,
  database: path.join(TMP, "restart.db"),
};
