import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

import catalogue from "../docs/reference-data/reference-catalogue.json";

const slugs = catalogue.tools.map((t) => t.slug).sort();

const STUB_RE = /adjust options and paste input|— adjust options|\bready\.\s*$/m;

test.describe.configure({ mode: "serial" });

test(`browser smoke for ${slugs.length} tool pages`, async ({ page }) => {
  test.setTimeout(3_600_000);
  const results: {
    slug: string;
    ok: boolean;
    errorBoundary: boolean;
    noWorkspace: boolean;
    thinUi: boolean;
    consoleErrors: string[];
  }[] = [];

  for (const slug of slugs) {
    const consoleErrors: string[] = [];
    const onConsole = (msg: { type: () => string; text: () => string }) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    };
    page.on("console", onConsole);

    let ok = true;
    let errorBoundary = false;
    let noWorkspace = false;
    let thinUi = false;

    try {
      const res = await page.goto(`/tools/${slug}/`, { waitUntil: "domcontentloaded" });
      expect(res?.ok(), slug).toBeTruthy();

      await page.getByRole("heading", { level: 1 }).waitFor({ state: "visible", timeout: 15_000 });

      const crashed = await page.getByText("This tool stopped unexpectedly").count();
      errorBoundary = crashed > 0;
      if (errorBoundary) ok = false;

      await page
        .locator('[aria-busy="true"][aria-label="Loading tool"]')
        .waitFor({ state: "detached", timeout: 30_000 })
        .catch(() => {});

      const workspace = page.locator('[role="status"]').first();
      const hasStatus = (await workspace.count()) > 0;
      const hasTextarea = (await page.locator("textarea").count()) > 0;
      const hasButton = (await page.locator("main button, [role='main'] button").count()) > 0;
      const hasDrop = (await page.getByText(/drop|paste|open file/i).count()) > 0;
      noWorkspace = !hasStatus && !hasTextarea && !hasButton && !hasDrop;
      if (noWorkspace) ok = false;

      const body = await page.locator("body").innerText();
      if (STUB_RE.test(body) || body.includes(`${slug} ready`)) thinUi = true;
    } catch (e) {
      ok = false;
      consoleErrors.push(e instanceof Error ? e.message : String(e));
    } finally {
      page.off("console", onConsole);
    }

    results.push({ slug, ok, errorBoundary, noWorkspace, thinUi, consoleErrors });
  }

  const failed = results.filter((r) => !r.ok);
  const thin = results.filter((r) => r.thinUi);
  writeFileSync(
    join(process.cwd(), "scripts", "audit", "tool-ui-browser-details.json"),
    JSON.stringify({ total: slugs.length, failed, thin, results }, null, 2),
  );

  expect(failed, `${failed.length} tools failed browser smoke — see scripts/audit/tool-ui-browser-details.json`).toEqual([]);
  expect(thin, `${thin.length} tools look like stubs — see scripts/audit/tool-ui-browser-details.json`).toEqual([]);
});