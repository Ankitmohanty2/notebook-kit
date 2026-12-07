import { describe, expect, it } from "vitest";
import { iconSizesForBase, parseIconSizeFromName } from "./app-icons";

describe("app-icon-generator", () => {
  it("lists sizes up to base", () => {
    expect(iconSizesForBase(1024)).toContain(1024);
    expect(iconSizesForBase(1024)).toContain(16);
    expect(iconSizesForBase(128)).not.toContain(512);
  });

  it("parses icon filenames", () => {
    expect(parseIconSizeFromName("icon-180x180.png")).toBe(180);
  });
});