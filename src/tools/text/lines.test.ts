import { describe, expect, it } from "vitest";
import {
  addLineNumbers,
  removeDuplicateLines,
  removeEmptyLines,
  removeExtraSpaces,
  reverseLines,
  shuffleLines,
  sortLines,
  trimWhitespace,
} from "./lines";

describe("remove-duplicate-lines", () => {
  it("keeps the first occurrence", () => {
    expect(removeDuplicateLines("a\nb\na\nB", { caseSensitive: true, trim: false, keepEmpty: false })).toBe("a\nb\nB");
    expect(removeDuplicateLines("a\nb\na\nB", { caseSensitive: false, trim: false, keepEmpty: false })).toBe("a\nb");
  });
  it("optionally trims and keeps blank lines", () => {
    expect(removeDuplicateLines(" a\na \n\n\nb", { caseSensitive: true, trim: true, keepEmpty: true })).toBe(" a\n\n\nb");
  });
  it("handles CRLF input", () => {
    expect(removeDuplicateLines("x\r\nx\r\ny", { caseSensitive: true, trim: false, keepEmpty: false })).toBe("x\ny");
  });
});

describe("remove-empty-lines", () => {
  it("removes empty and whitespace-only lines", () => {
    expect(removeEmptyLines("a\n\n  \nb", { whitespaceIsEmpty: true })).toBe("a\nb");
    expect(removeEmptyLines("a\n\n  \nb", { whitespaceIsEmpty: false })).toBe("a\n  \nb");
  });
});

describe("remove-extra-spaces", () => {
  it("collapses runs of whitespace and blank lines", () => {
    expect(removeExtraSpaces("  a   b\t\tc  \n\n\n d", { collapseBlankLines: true })).toBe("a b c\n\nd");
  });
});

describe("trim-whitespace", () => {
  it("trims each line", () => {
    expect(trimWhitespace("  a  \n b ", { mode: "both" })).toBe("a\nb");
    expect(trimWhitespace("  a  ", { mode: "start" })).toBe("a  ");
    expect(trimWhitespace("  a  ", { mode: "end" })).toBe("  a");
  });
});

describe("reverse-lines and shuffle-lines", () => {
  it("reverses", () => expect(reverseLines("1\n2\n3")).toBe("3\n2\n1"));
  it("shuffles without losing lines", () => {
    const input = Array.from({ length: 50 }, (_, i) => `line ${i}`).join("\n");
    expect(shuffleLines(input).split("\n").sort()).toEqual(input.split("\n").sort());
  });
});

describe("sort-lines", () => {
  const base = { descending: false, caseSensitive: false, unique: false, removeEmpty: false };
  it("sorts naturally", () => {
    expect(sortLines("item10\nitem2\nitem1", { ...base, mode: "natural" })).toBe("item1\nitem2\nitem10");
  });
  it("sorts by length, descending, unique", () => {
    expect(sortLines("bb\na\nccc\na", { ...base, mode: "length", descending: true, unique: true })).toBe("ccc\nbb\na");
  });
  it("removes empty lines when asked", () => {
    expect(sortLines("b\n\na", { ...base, mode: "alpha", removeEmpty: true })).toBe("a\nb");
  });
});

describe("line-numbers", () => {
  it("numbers lines with padding", () => {
    const text = Array.from({ length: 10 }, (_, i) => String.fromCharCode(97 + i)).join("\n");
    const out = addLineNumbers(text, { start: 1, separator: ". ", pad: true, skipEmpty: false }).split("\n");
    expect(out[0]).toBe(" 1. a");
    expect(out[9]).toBe("10. j");
  });
  it("skips empty lines without consuming numbers", () => {
    expect(addLineNumbers("a\n\nb", { start: 5, separator: " ", pad: false, skipEmpty: true })).toBe("5 a\n\n6 b");
  });
});
