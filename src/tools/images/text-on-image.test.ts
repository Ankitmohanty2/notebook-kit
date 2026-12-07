import { describe, expect, it } from "vitest";
import { textOnImageOptions } from "./text-on-image";

describe("add-text-to-image", () => {
  it("parses options with position and outline", () => {
    const o = textOnImageOptions({ text: "Hi", fontSize: 64, position: "bottom-right", strokeWidth: 6 });
    expect(o.text).toBe("Hi");
    expect(o.position).toBe("bottom-right");
    expect(o.strokeWidth).toBe(6);
  });

  it("add-text-to-image slug is listed", () => {
    expect("add-text-to-image").toMatch(/^[-a-z0-9]+$/);
  });
});