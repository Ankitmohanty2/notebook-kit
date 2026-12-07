import { describe, expect, it } from "vitest";
import { analyze, duplicateWords, duration, graphemes, lines, paragraphs, repeatedPhrases, sentences, words } from "./stats";

describe("word-counter", () => {
  it("counts words including contractions and hyphenation", () => {
    expect(words("It's a well-known fact, isn't it?")).toEqual(["It's", "a", "well-known", "fact", "isn't", "it"]);
    expect(words("")).toHaveLength(0);
  });
  it("handles numbers and non-Latin scripts", () => {
    expect(words("Version 2 released — Привет мир")).toHaveLength(5);
  });
});

describe("character-counter", () => {
  it("counts emoji and combined characters as one", () => {
    expect(graphemes("👍🏽 é")).toBe(3);
    expect(analyze("a b").charactersNoSpaces).toBe(2);
  });
});

describe("sentence-counter and paragraph-counter and line-counter", () => {
  it("counts sentences", () => {
    expect(sentences("Hello there. How are you? Fine! Mr. Smith")).toBe(4);
    expect(sentences("   ")).toBe(0);
  });
  it("counts paragraphs and lines", () => {
    expect(paragraphs("one\ntwo\n\nthree\n\n\n")).toBe(2);
    expect(lines("a\n\nb")).toEqual({ total: 3, nonEmpty: 2 });
  });
});

describe("reading-time", () => {
  it("formats durations", () => {
    expect(duration(0, 238).label).toBe("0 sec");
    expect(duration(119, 238).label).toBe("30 sec");
    expect(duration(476, 238).label).toBe("2 min");
    expect(duration(500, 200).label).toBe("2 min 30 sec");
  });
});

describe("text-analyzer", () => {
  it("summarises a text", () => {
    const s = analyze("The cat sat. The cat ran away quickly!\n\nDogs bark.");
    expect(s.words).toBe(10);
    expect(s.sentences).toBe(3);
    expect(s.paragraphs).toBe(2);
    expect(s.topWords[0]).toEqual({ word: "cat", count: 2 });
    expect(s.longestWord).toBe("quickly");
  });
});

describe("duplicate-word-finder and repeated-phrase-finder", () => {
  it("finds doubled words with line numbers", () => {
    expect(duplicateWords("this is the the end\nok ok")).toEqual([
      { word: "the", line: 1 },
      { word: "ok", line: 2 },
    ]);
  });
  it("finds repeated n-grams", () => {
    expect(repeatedPhrases("at the end of the day, at the end of it", 3)[0]).toEqual({ phrase: "at the end", count: 2 });
  });
});
