import { describe, expect, it } from "vitest";
import { formatMarkdown, markdownDiff, markdownLinks, markdownToHtml, markdownToc, htmlToMarkdown } from "./markdown";
import { cleanText, textDiff } from "./clean-diff";

describe("markdown-to-html", () => {
  it("renders headings", () => {
    expect(markdownToHtml("# Hello")).toContain("<h1");
  });
});

describe("markdown-preview", () => {
  it("sanitizes script tags", () => {
    expect(markdownToHtml('<script>x</script>**hi**')).not.toContain("<script");
  });
});

describe("markdown-formatter", () => {
  it("trims blank runs", () => {
    expect(formatMarkdown("a\n\n\n\nb")).toBe("a\n\nb");
  });
});

describe("markdown-toc", () => {
  it("lists headings", () => {
    expect(markdownToc("# One\n## Two")).toContain("One");
  });
});

describe("markdown-link-extractor", () => {
  it("finds links", () => {
    expect(markdownLinks("[x](https://a.test)")).toContain("https://a.test");
  });
});

describe("text-cleaner", () => {
  it("trims and collapses spaces", () => {
    expect(cleanText("  hello   world  \n")).toBe("hello world");
  });
});

describe("text-diff", () => {
  it("marks removed lines", () => {
    expect(textDiff("a\n", "b\n")).toContain("- a");
  });
});

describe("markdown-diff", () => {
  it("diffs documents", () => {
    expect(markdownDiff("# a\n", "# b\n")).toContain("- # a");
  });
});

describe("html-to-markdown", () => {
  it("extracts link", () => {
    expect(htmlToMarkdown('<a href="https://x.test">hi</a>')).toContain("https://x.test");
  });
});

describe("markdown-editor", () => {
  it("uses same pipeline as preview", () => {
    expect(markdownToHtml("**bold**")).toContain("<strong");
  });
});