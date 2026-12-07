/**
 * Production readiness gate: lint, build, registry, vitest (unit + UI mount), static stub scan,
 * Jellykit folder parity, and Playwright browser smoke (546 tool pages on production build).
 *
 * Usage: node scripts/audit/production-qa.mjs
 * Env: PORT (default 3000), PLAYWRIGHT_CHANNEL (default chrome), SKIP_BROWSER=1 to skip Playwright
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const PORT = process.env.PORT ?? "3000";
const report = { startedAt: new Date().toISOString(), steps: [], pass: true };

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: root, shell: true, stdio: "inherit", ...opts });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`))));
  });
}

function record(name, ok, detail = {}) {
  report.steps.push({ name, ok, at: new Date().toISOString(), ...detail });
  if (!ok) report.pass = false;
}

function loadJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), "utf8"));
}

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["next", "start", "-p", PORT], { cwd: root, shell: true, stdio: "pipe" });
    let ready = false;
    const onData = (buf) => {
      const s = buf.toString();
      if (s.includes("Ready") || s.includes("started server")) {
        ready = true;
        resolve(child);
      }
    };
    child.stdout?.on("data", onData);
    child.stderr?.on("data", onData);
    child.on("exit", (code) => {
      if (!ready) reject(new Error(`next start exited ${code}`));
    });
    setTimeout(() => {
      if (!ready) reject(new Error("next start timeout (90s)"));
    }, 90_000);
  });
}

async function main() {
  mkdirSync(join(root, "scripts", "audit"), { recursive: true });

  try {
    await run("node", ["scripts/audit/compare-jellykit-export.mjs"]);
    const jelly = loadJson("scripts/audit/jellykit-parity.json");
    const jellyOk =
      jelly.catalogueToolsMissingLoader?.length === 0 &&
      jelly.loadersForMissingJellyFolder?.length === 0 &&
      jelly.onlyInCatalogueNotJellyFolders?.length === 0;
    record("jellykit-parity", jellyOk, { jelly });
  } catch (e) {
    record("jellykit-parity", false, { error: String(e) });
  }

  try {
    await run("npm", ["run", "lint"]);
    record("eslint", true);
  } catch (e) {
    record("eslint", false, { error: String(e) });
  }

  try {
    await run("npm", ["run", "build"]);
    record("next-build", true);
  } catch (e) {
    record("next-build", false, { error: String(e) });
    throw new Error("Build failed — fix before browser smoke.");
  }

  try {
    await run("npm", ["test"]);
    record("vitest-unit", true);
  } catch (e) {
    record("vitest-unit", false, { error: String(e) });
  }

  try {
    await run("npm", ["run", "test:ui"]);
    const vitestUi = loadJson("scripts/audit/tool-ui-vitest-report.json");
    const uiOk = vitestUi.renderFailures?.length === 0 && vitestUi.missingShell?.length === 0;
    record("vitest-ui-mount", uiOk, { vitestUi });
  } catch (e) {
    record("vitest-ui-mount", false, { error: String(e) });
  }

  try {
    await run("node", ["scripts/audit/tool-ui-static.mjs"]);
    const stat = loadJson("scripts/audit/tool-ui-static-report.json");
    record("static-stub-scan", stat.stubMarkersFound === 0, { stat });
  } catch (e) {
    record("static-stub-scan", false, { error: String(e) });
  }

  if (process.env.SKIP_BROWSER === "1") {
    record("playwright-browser-smoke", true, { skipped: true });
  } else {
    let server;
    try {
      server = await startServer();
      await run("npx", ["playwright", "test", "e2e/tools-browser-smoke.spec.ts"], {
        env: { ...process.env, PORT, PLAYWRIGHT_CHANNEL: process.env.PLAYWRIGHT_CHANNEL ?? "chrome" },
      });
      const browser = loadJson("scripts/audit/tool-ui-browser-details.json");
      const failed = browser.failed?.length ?? 0;
      const thin = browser.thin?.length ?? 0;
      record("playwright-browser-smoke", failed === 0, { failed, thin, total: browser.total });
      if (thin > 0) {
        record("playwright-thin-ui", false, { thin: browser.thin });
        report.pass = false;
      } else {
        record("playwright-thin-ui", true);
      }
    } catch (e) {
      record("playwright-browser-smoke", false, { error: String(e) });
    } finally {
      server?.kill();
    }
  }

  report.finishedAt = new Date().toISOString();
  writeFileSync(join(root, "scripts", "audit", "production-qa-report.json"), JSON.stringify(report, null, 2));
  console.log("\n=== Production QA ===");
  console.log(report.pass ? "PASS" : "FAIL");
  console.log("Report: scripts/audit/production-qa-report.json");
  if (!report.pass) process.exit(1);
}

main().catch((e) => {
  report.finishedAt = new Date().toISOString();
  report.pass = false;
  report.fatal = String(e);
  writeFileSync(join(root, "scripts/audit", "production-qa-report.json"), JSON.stringify(report, null, 2));
  console.error(e);
  process.exit(1);
});