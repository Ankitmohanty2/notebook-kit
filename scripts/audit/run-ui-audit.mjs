import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const PORT = process.env.PORT ?? "3000";

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: root, shell: true, stdio: "inherit", ...opts });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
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
      if (!ready) reject(new Error(`server exited ${code}`));
    });
    setTimeout(() => {
      if (!ready) reject(new Error("server start timeout"));
    }, 60_000);
  });
}

async function main() {
  console.log("1/3 Vitest UI mount smoke…");
  await run("npx", ["vitest", "run", "src/lib/registry/registry.ui.test.tsx"]);

  console.log("2/3 Starting production server…");
  const server = await startServer();
  try {
    console.log("3/3 Playwright browser smoke…");
    await run("npx", ["playwright", "test", "e2e/tools-browser-smoke.spec.ts"], {
      env: { ...process.env, PORT },
    });
  } finally {
    server.kill();
  }

  const summary = {
    at: new Date().toISOString(),
    vitest: JSON.parse(readFileSync(join(root, "scripts/audit/tool-ui-vitest-report.json"), "utf8")),
  };
  try {
    summary.browser = JSON.parse(readFileSync(join(root, "scripts/audit/tool-ui-browser-details.json"), "utf8"));
  } catch {
    summary.browser = null;
  }
  writeFileSync(join(root, "scripts/audit/tool-ui-summary.json"), JSON.stringify(summary, null, 2));
  console.log("Done — scripts/audit/tool-ui-summary.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});