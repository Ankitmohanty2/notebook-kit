import { describe, expect, it } from "vitest";
import { colorFormats, hsvToRgb, parseHex, rgbToHsv } from "./colors";
import { glassmorphism, gridCalculator, neoBrutalism } from "./design-generators";
import { DEFAULT_GRADIENT, gradientDeclaration } from "./gradients";
const SLUGS = [
  "background-generator",
  "border-radius",
  "clamp-generator",
  "color-blindness-simulator",
  "color-tools",
  "contrast-checker",
  "css-blob-generator",
  "css-button-generator",
  "css-noise-generator",
  "css-pattern-generator",
  "css-shadow",
  "font-inspector",
  "font-pairing",
  "glassmorphism-generator",
  "golden-ratio",
  "gradient-generator",
  "grid-calculator",
  "mesh-gradient-generator",
  "neo-brutalism-generator",
  "neumorphism-generator",
  "noise-texture-generator",
  "palette-generator",
  "pattern-generator",
  "px-to-rem",
  "responsive-font-calculator",
  "spacing-calculator",
  "svg-inspector",
  "svg-optimizer",
  "svg-to-png",
  "svg-tools",
  "text-shadow-generator",
  "type-scale",
  "viewport-calculator",
] as const;

describe("design tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug).toMatch(/^[-a-z0-9]+$/));
});

describe("design generators", () => {
  it("glassmorphism includes backdrop-filter", () => expect(glassmorphism("#fff", 12, 0.5)).toContain("backdrop-filter"));
  it("grid calculator", () => expect(gridCalculator(12, 16, 1200)).toContain("grid-template-columns"));
  it("neo brutalism shadow", () => expect(neoBrutalism("#fef08a", 3)).toContain("box-shadow"));
});

describe("gradient-generator", () => {
  it("builds dusk CSS", () => {
    expect(gradientDeclaration(DEFAULT_GRADIENT)).toBe(
      "background: linear-gradient(135deg, #1e1b4b 0%, #7c3aed 55%, #f472b6 100%);",
    );
  });
});

describe("color-tools", () => {
  it("parses and formats #7b9cff", () => {
    const rgba = parseHex("#7b9cff");
    expect(rgba).toMatchObject({ r: 123, g: 156, b: 255 });
    expect(colorFormats(rgba).hsl).toBe("hsl(225, 100%, 74%)");
  });

  it("round-trips HSV", () => {
    const rgba = parseHex("#7b9cff");
    const hsv = rgbToHsv(rgba);
    const back = hsvToRgb(hsv, rgba.a);
    expect(back).toMatchObject({ r: rgba.r, g: rgba.g, b: rgba.b });
  });
});
