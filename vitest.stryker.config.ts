import { mergeConfig } from "vitest/config";
import base from "./vitest.config";

// Random sequences could kill a planted bug on one run and miss it on the next,
// so the mutation score counts only the repeatable tests.
export default mergeConfig(base, {
  test: { exclude: ["**/node_modules/**", "src/regressions/17-random-sequences.test.tsx"] },
});
