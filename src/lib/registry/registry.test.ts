import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import reference from "../../../docs/reference-data/reference-catalogue.json";
import { LOADERS } from "@/tools/loaders";
import { TOOL_MANIFEST } from "@/tools/manifest";
import { CATALOGUE } from "./catalogue.generated";
import { ICONS } from "./icons.generated";
import {
  CATEGORIES,
  getTool,
  implementedCount,
  relatedTools,
  sortRecommended,
  toolsAccepting,
  toolsInCategory,
  TOOLS,
  TOTAL_TOOLS,
} from "./index";

const TOOLS_DIR = join(process.cwd(), "src", "tools");

describe("catalogue", () => {
  it("contains every audited reference tool exactly once", () => {
    expect(TOTAL_TOOLS).toBe(reference.sitemapToolCount);
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
  });

  it("derives category counts from the registry, matching the audit", () => {
    for (const c of CATEGORIES) {
      expect(toolsInCategory(c.id).length, c.id).toBe(reference.listedPerCategory[c.id]);
    }
  });

  it("puts the primary category first and has an icon for every tool", () => {
    for (const t of CATALOGUE) {
      expect(t.categories[0]).toBe(t.category);
      expect(ICONS[t.icon], t.slug).toBeDefined();
      expect(t.description.length, t.slug).toBeGreaterThan(5);
      const glued = t.description.startsWith(t.name) && /^\p{Lu}/u.test(t.description.slice(t.name.length));
      expect(glued, `${t.slug} description has the name glued on`).toBe(false);
    }
  });
});

describe("implementation manifest", () => {
  const slugs = Object.keys(TOOL_MANIFEST);

  it("only lists catalogued tools", () => {
    for (const slug of slugs) expect(getTool(slug), slug).toBeDefined();
  });

  it("has a loader for every implemented tool and no loader for planned tools", () => {
    expect(Object.keys(LOADERS).sort()).toEqual([...slugs].sort());
  });

  it("points every implemented tool at an existing test file that mentions it", () => {
    for (const [slug, entry] of Object.entries(TOOL_MANIFEST)) {
      const file = join(TOOLS_DIR, entry.test);
      expect(existsSync(file), `${slug}: ${entry.test} missing`).toBe(true);
      expect(readFileSync(file, "utf8").includes(slug), `${slug} not mentioned in ${entry.test}`).toBe(true);
    }
  });

  it("marks exactly the manifest tools as implemented", () => {
    expect(implementedCount()).toBe(slugs.length);
    for (const t of TOOLS) expect(t.status === "implemented", t.slug).toBe(slugs.includes(t.slug));
  });

  it(
    "loads a component for every implemented tool",
    async () => {
      for (const [slug, load] of Object.entries(LOADERS)) {
        expect(typeof (await load()), slug).toBe("function");
      }
    },
    120_000,
  );

  it("does not claim local processing for network tools", () => {
    for (const [slug, entry] of Object.entries(TOOL_MANIFEST)) {
      if (entry.processing === "server") expect(entry.privacy, slug).toBe("network");
    }
  });
});

describe("helpers", () => {
  it("sorts implemented tools first", () => {
    const sorted = sortRecommended(TOOLS);
    const firstPlanned = sorted.findIndex((t) => t.status !== "implemented");
    if (firstPlanned >= 0) expect(sorted.slice(firstPlanned).every((t) => t.status !== "implemented")).toBe(true);
  });

  it("ranks tools with similar names as related", () => {
    const related = relatedTools(getTool("css-formatter")!, 4).map((t) => t.slug);
    expect(related).toContain("css-minifier");
  });

  it("returns related tools without the tool itself", () => {
    const tool = TOOLS[0];
    const related = relatedTools(tool, 6);
    expect(related.length).toBeGreaterThan(0);
    expect(related.some((t) => t.slug === tool.slug)).toBe(false);
  });

  it("finds tools by input kind", () => {
    expect(toolsAccepting("pdf").every((t) => t.accepts.includes("pdf") || t.accepts.includes("any"))).toBe(true);
    expect(toolsAccepting("pdf").length).toBeGreaterThan(0);
  });
});
