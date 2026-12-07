import { describe, expect, it } from "vitest";
import { getCategory } from "./categories";
import { getTool } from "./index";
import { toolGuideSteps, toolSeoTitle, toolTrustLine } from "./tool-seo";

describe("tool-seo", () => {
  it("builds a Jellykit-style title for color-tools", () => {
    const tool = getTool("color-tools");
    expect(tool).toBeDefined();
    expect(toolSeoTitle(tool!)).toBe(
      "How to pick and convert HEX, RGB, HSL, HSV and OKLCH for free, with no upload",
    );
  });

  it("returns three guide steps", () => {
    const tool = getTool("json-formatter");
    expect(tool).toBeDefined();
    expect(toolGuideSteps(tool!)).toHaveLength(3);
  });

  it("trust line uses category title", () => {
    expect(toolTrustLine(getCategory("design"))).toBe("Design tools · Free · No upload · No sign-up");
  });
});