import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/dist/", "**/coverage/", "e2e/tmp/", "e2e/test-results/", "e2e/playwright-report/"]),
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  tseslint.configs.recommended,
  { rules: { complexity: ["error", { max: 15 }] } },
  {
    files: ["frontend/src/**"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
  },
  { files: ["**/*.{js,mjs}"], languageOptions: { globals: globals.node } },
  // Last, because it turns off the rules that Prettier already takes care of
  prettier,
);
