import { describe, expect, it } from "vitest";
import { fancyToPlain, STYLES, upsideDown } from "./fancy";
import { decodeEntities, findReplace, slugify, smartQuotes, stripHtmlTags, visualizeWhitespace } from "./misc";

describe("slug-generator", () => {
  const o = { separator: "-", lowercase: true, maxLength: 0 };
  it("folds accents and punctuation", () => {
    expect(slugify("  Crème Brûlée & Café — 2024!  ", o)).toBe("creme-brulee-and-cafe-2024");
    expect(slugify("Straße Ærø", o)).toBe("strasse-aero");
  });
  it("respects separator and max length on a word boundary", () => {
    expect(slugify("one two three four", { ...o, separator: "_" })).toBe("one_two_three_four");
    expect(slugify("one two three four", { ...o, maxLength: 12 })).toBe("one-two");
  });
});

describe("strip-html-tags", () => {
  it("removes tags, scripts, styles and comments", () => {
    const html = `<style>p{}</style><p>Hello <b>world</b> &amp; you</p><!-- x --><script>alert(1)</script><div>Next</div>`;
    expect(stripHtmlTags(html, { keepLineBreaks: true, decode: true })).toBe("Hello world & you\n\nNext");
    expect(stripHtmlTags(html, { keepLineBreaks: false, decode: false })).toBe("Hello world &amp; you Next");
  });
  it("decodes numeric entities and leaves unknown ones", () => {
    expect(decodeEntities("&#x1F600; &#169; &bogus;")).toBe("😀 © &bogus;");
  });
});

describe("smart-quotes", () => {
  it("curls quotes and apostrophes", () => {
    expect(smartQuotes(`"Hi," she said. 'It's fine' -- ok...`, { dashes: true, ellipsis: true })).toBe(
      "\u201CHi,\u201D she said. \u2018It\u2019s fine\u2019 \u2013 ok\u2026",
    );
  });
});

describe("whitespace-visualizer", () => {
  it("shows spaces, tabs, newlines and zero-width characters", () => {
    expect(visualizeWhitespace("a b\tc\u200B\n")).toBe("a·b→\tc⟨U+200B⟩¶\n");
  });
});

describe("find-replace", () => {
  const base = { regex: false, caseSensitive: false, wholeWord: false };
  it("replaces literal text, counting matches", () => {
    expect(findReplace("a.b A.B", { ...base, find: "a.b", replace: "x" })).toEqual({ output: "x x", count: 2 });
  });
  it("supports whole words and regex groups", () => {
    expect(findReplace("cat category cat", { ...base, find: "cat", replace: "dog", wholeWord: true }).output).toBe("dog category dog");
    expect(findReplace("2024-01-31", { ...base, regex: true, find: "(\\d+)-(\\d+)-(\\d+)", replace: "$3/$2/$1" }).output).toBe(
      "31/01/2024",
    );
    expect(findReplace("John Smith", { ...base, regex: true, find: "(?<f>\\w+) (?<l>\\w+)", replace: "$<l>, $<f>" }).output).toBe(
      "Smith, John",
    );
  });
  it("reports invalid regular expressions", () => {
    expect(() => findReplace("x", { ...base, regex: true, find: "(", replace: "" })).toThrow(/Invalid regular expression/);
  });
});

describe("fancy text (bold-text-generator, italic-text-generator, cursive-text-generator, bubble-text, small-caps-text, strikethrough-text, upside-down-text, fancy-text-generator)", () => {
  it("converts letters and digits", () => {
    expect(STYLES.bold.convert("Ab1")).toBe("𝐀𝐛𝟏");
    expect(STYLES.italic.convert("h")).toBe("ℎ");
    expect(STYLES.script.convert("Be")).toBe("ℬℯ");
    expect(STYLES.bubble.convert("a0 9")).toBe("ⓐ⓪ ⑨");
    expect(STYLES.smallCaps.convert("Hi")).toBe("ʜɪ");
    expect(STYLES.strikethrough.convert("ab c")).toBe("a\u0336b\u0336 c\u0336");
    expect(upsideDown("hello!")).toBe("¡ollǝɥ");
  });
  it("leaves unsupported characters untouched", () => {
    expect(STYLES.bold.convert("é ✓")).toBe("é ✓");
  });
});

describe("fancy-to-plain-text", () => {
  it("round-trips the reversible styles", () => {
    for (const id of ["bold", "italic", "script", "fraktur", "doubleStruck", "monospace", "bubble", "fullwidth", "smallCaps", "strikethrough"] as const) {
      expect(fancyToPlain(STYLES[id].convert("hello world")), id).toBe("hello world");
    }
  });
});
