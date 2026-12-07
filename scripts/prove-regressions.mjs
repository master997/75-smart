// Proves the regression tests detect the bugs: runs today's tests against the
// code as it was at c938dd8. Every regression test must fail there, and every
// control must pass (otherwise the harness is broken, not the app).
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const BASE = "c938dd8";
const root = resolve(import.meta.dirname, "..");
const old = join(mkdtempSync(join(tmpdir(), "75-smart-")), "old");
const results = [];

try {
  execFileSync("git", ["worktree", "add", "--detach", old, BASE], { cwd: root, stdio: "inherit" });
  symlinkSync(join(root, "node_modules"), join(old, "node_modules"));
  for (const path of ["src/regressions", "src/test", "vitest.config.js"]) {
    cpSync(join(root, path), join(old, path), { recursive: true });
  }

  const unit = join(old, "unit.json");
  spawnSync("npx", ["vitest", "run", "src/regressions", "src/test", "--reporter=json", `--outputFile=${unit}`], { cwd: old });
  for (const file of JSON.parse(readFileSync(unit, "utf8")).testResults) {
    for (const t of file.assertionResults) {
      results.push({ name: t.title, control: t.title.startsWith("control:"), passed: t.status === "passed" });
    }
  }

  const e2e = join(old, "e2e.json");
  spawnSync("npx", ["playwright", "test"], {
    cwd: root, env: { ...process.env, APP_DIR: old, APP_PORT: "5311", PW_JSON: e2e },
  });
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      for (const t of spec.tests) {
        results.push({
          name: `[${t.projectName}] ${spec.title}`,
          control: !spec.tags.includes("regression"),
          passed: t.status === "expected",
        });
      }
    }
    (suite.suites || []).forEach(walk);
  };
  JSON.parse(readFileSync(e2e, "utf8")).suites.forEach(walk);
} finally {
  spawnSync("git", ["worktree", "remove", "--force", old], { cwd: root });
  rmSync(resolve(old, ".."), { recursive: true, force: true });
}

const wrong = results.filter((r) => r.passed !== r.control);
for (const r of results) {
  console.log(`${wrong.includes(r) ? "WRONG" : "ok   "} ${r.passed ? "passes" : "fails "} on ${BASE}  ${r.name}`);
}
const count = (control) => results.filter((r) => r.control === control).length;
console.log(`\n${count(false)} regression tests should fail on ${BASE}, ${count(true)} controls should pass; ${wrong.length} did not.`);
process.exit(wrong.length || !count(false) || !count(true) ? 1 : 0);
