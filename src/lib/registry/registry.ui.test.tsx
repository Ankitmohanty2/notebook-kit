/**
 * @vitest-environment jsdom
 */
import { render, waitFor } from "@testing-library/react";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setupBrowserMocks } from "@/test/browser-mocks";
import { LOADERS } from "@/tools/loaders";

const STUB_PATTERNS = [
  /adjust options and paste input/i,
  /\bready\.\s*$/m,
  /Generated locally/i,
  /Drop audio on Audio Converter/i,
  /Browser video transcoding is limited/i,
];

function hasToolShell(container: HTMLElement) {
  return Boolean(
    container.querySelector(
      '[role="status"], textarea, input:not([type="hidden"]), button, [aria-label="Settings"]',
    ),
  );
}

beforeAll(() => {
  setupBrowserMocks();
});

const slugs = Object.keys(LOADERS).sort();
const report: {
  total: number;
  renderFailures: { slug: string; reason: string }[];
  missingShell: string[];
  thinUi: string[];
} = {
  total: slugs.length,
  renderFailures: [],
  missingShell: [],
  thinUi: [],
};

describe("tool UI mount smoke (all implemented tools)", () => {
  it(
    `mounts ${slugs.length} tools without throwing`,
    async () => {
    for (const slug of slugs) {
      try {
        const Tool = await LOADERS[slug]();
        const { container, unmount } = render(<Tool slug={slug} />);
        await waitFor(
          () => {
            if (!hasToolShell(container)) throw new Error("waiting for shell");
          },
          { timeout: 5000 },
        ).catch(() => {
          if (!hasToolShell(container)) report.missingShell.push(slug);
        });
        const text = container.textContent ?? "";
        if (STUB_PATTERNS.some((re) => re.test(text)) || text.includes(`${slug} ready`)) {
          report.thinUi.push(slug);
        }
        unmount();
      } catch (e) {
        report.renderFailures.push({
          slug,
          reason: e instanceof Error ? e.message : String(e),
        });
      }
    }

    expect(report.renderFailures, JSON.stringify(report.renderFailures, null, 2)).toEqual([]);
    expect(report.missingShell, JSON.stringify(report.missingShell, null, 2)).toEqual([]);
    },
    600_000,
  );
});

afterAll(() => {
  const auditDir = join(process.cwd(), "scripts", "audit");
  try {
    const staticThin = JSON.parse(readFileSync(join(auditDir, "tool-ui-static-report.json"), "utf8")).thinUi.map(
      (t: { slug: string }) => t.slug,
    ) as string[];
    report.thinUi = [...new Set([...report.thinUi, ...staticThin])].sort();
  } catch {
    /* static report optional */
  }
  writeFileSync(join(auditDir, "tool-ui-vitest-report.json"), JSON.stringify(report, null, 2));
});