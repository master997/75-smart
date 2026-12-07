import js from "@eslint/js";
import effects from "eslint-plugin-react-you-might-not-need-an-effect";
import reactHooks from "eslint-plugin-react-hooks";
import sonarjs from "eslint-plugin-sonarjs";
import { defineConfig, globalIgnores } from "eslint/config";
import ts from "typescript-eslint";

// The rules most often recommended against the habits of AI-written code:
// escape hatches from the type system, impossible checks, and sprawl.
export default defineConfig([
  globalIgnores(["dist", "reports", ".stryker-tmp", "test-results", "*.config.js"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ts.configs.strictTypeChecked, reactHooks.configs.flat.recommended, effects.configs.recommended],
    plugins: { sonarjs },
    languageOptions: { parserOptions: { projectService: true } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" },
    rules: {
      // No lying to the compiler (strictTypeChecked already bans `any`, `!` and checks that can't fail)
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      // No sprawl
      complexity: ["error", 8],
      "max-depth": ["error", 2],
      "max-params": ["error", 4],
      "max-lines": ["error", 250],
      "sonarjs/cognitive-complexity": ["error", 8],
      "sonarjs/no-identical-functions": "error",
      "sonarjs/no-duplicated-branches": "error",
      "sonarjs/no-nested-conditional": "error",
    },
  },
  {
    // The random test is one long walk through the app's actions
    files: ["src/regressions/17-random-sequences.test.tsx"],
    rules: { complexity: "off", "max-depth": "off", "max-params": "off", "sonarjs/cognitive-complexity": "off" },
  },
]);
