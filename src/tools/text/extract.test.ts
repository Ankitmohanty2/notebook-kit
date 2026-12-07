import { describe, expect, it } from "vitest";
import { extractEmails, extractHashtags, extractMentions, extractNumbers, extractPhoneNumbers, extractUrls } from "./extract";

const o = { unique: true, sort: false };

describe("extract-emails", () => {
  it("finds addresses and de-duplicates case-insensitively", () => {
    const text = "Mail Ann@Example.com or bob.smith+tag@mail.co.uk. Again: ann@example.com; not@valid";
    expect(extractEmails(text, o)).toBe("Ann@Example.com\nbob.smith+tag@mail.co.uk");
  });
});

describe("extract-urls", () => {
  it("strips trailing punctuation and unbalanced brackets", () => {
    const text = "See https://example.com/a?b=1, (https://x.dev/path) and www.site.org. Also https://en.wikipedia.org/wiki/Foo_(bar).";
    expect(extractUrls(text, o).split("\n")).toEqual([
      "https://example.com/a?b=1",
      "https://x.dev/path",
      "www.site.org",
      "https://en.wikipedia.org/wiki/Foo_(bar)",
    ]);
  });
});

describe("extract-hashtags and extract-mentions", () => {
  it("finds hashtags but not anchors or numbers", () => {
    expect(extractHashtags("Love #TypeScript and #typescript! Issue #123, url.com/#anchor, #café", o)).toBe("#TypeScript\n#café");
  });
  it("finds mentions but not emails", () => {
    expect(extractMentions("Thanks @ann_b and @Bob.Smith. Email me@site.com", o)).toBe("@ann_b\n@Bob.Smith");
  });
});

describe("extract-numbers", () => {
  it("handles signs, decimals, thousands separators and exponents", () => {
    expect(extractNumbers("Paid -12.50 for 3 items, total 1,234.5 or 2e3; v2 is not one", { unique: false, sort: false })).toBe(
      "-12.50\n3\n1,234.5\n2e3",
    );
  });
});

describe("extract-phone-numbers", () => {
  it("finds common formats and skips short numbers", () => {
    const text = "Call +1 (555) 123-4567 or 020 7946 0958. Room 12, year 2024.";
    expect(extractPhoneNumbers(text, o)).toBe("+1 (555) 123-4567\n020 7946 0958");
  });
});
