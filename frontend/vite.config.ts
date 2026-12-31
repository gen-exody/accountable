import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);

export default defineConfig({
  root: import.meta.dirname,
  // One for each port, so two copies of the app, such as the real one and the tests' one, don't share it
  cacheDir: path.resolve(import.meta.dirname, "..", "node_modules", ".vite", String(webPort)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  server: {
    host: "127.0.0.1",
    port: webPort,
    strictPort: true,
    proxy: {
      "/api": { target: `http://127.0.0.1:${apiPort}` },
    },
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test-setup.ts"],
    // A leftover test.only fails the run, instead of quietly skipping the file's other tests
    allowOnly: false,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      // The tests themselves and what only they use
      exclude: ["src/**/*.test.{ts,tsx}", "src/test-*.{ts,tsx}"],
      reporter: ["text"],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
