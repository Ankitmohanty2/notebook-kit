const wordSegmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;

/** Words as the user perceives them (handles CJK via Intl.Segmenter when available). */
export function words(text: string): string[] {
  if (wordSegmenter) {
    const out: string[] = [];
    // Hyphenated compounds ("well-known") count as one word, as in common word processors.
    let joinNext = false;
    let prevWasWord = false;
    for (const s of wordSegmenter.segment(text)) {
      if (s.isWordLike) {
        if (joinNext && out.length) out[out.length - 1] += `-${s.segment}`;
        else out.push(s.segment);
        joinNext = false;
        prevWasWord = true;
      } else {
        joinNext = prevWasWord && /^[-‐]$/.test(s.segment);
        prevWasWord = false;
      }
    }
    return out;
  }
  return text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
}

/** Number of user-perceived characters (grapheme clusters), so emoji count as one. */
export function graphemes(text: string): number {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)).length;
  }
  return [...text].length;
}

const ABBREVIATIONS = new Set(["mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e", "approx", "no", "fig"]);

export function sentences(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  const parts = t.split(/(?<=[.!?…。！？])["'”’)\]]*\s+(?=\S)/u);
  let count = 0;
  for (let i = 0; i < parts.length; i++) {
    if (!/[\p{L}\p{N}]/u.test(parts[i])) continue;
    const lastWord = parts[i].match(/([\p{L}.]+)\.$/u)?.[1]?.toLowerCase();
    // "Mr. Smith" continues the sentence.
    if (lastWord && ABBREVIATIONS.has(lastWord) && i < parts.length - 1) continue;
    count++;
  }
  return count;
}

export function paragraphs(text: string): number {
  return text.split(/\n\s*\n/).filter((p) => p.trim()).length;
}

export function lines(text: string): { total: number; nonEmpty: number } {
  if (!text) return { total: 0, nonEmpty: 0 };
  const all = text.split(/\r?\n/);
  return { total: all.length, nonEmpty: all.filter((l) => l.trim()).length };
}

/** Minutes at a words-per-minute rate, rounded up to whole seconds. */
export function duration(wordCount: number, wpm: number): { minutes: number; seconds: number; label: string } {
  const total = Math.ceil((wordCount / wpm) * 60);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const label = total === 0 ? "0 sec" : minutes === 0 ? `${seconds} sec` : seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} sec`;
  return { minutes, seconds, label };
}

const STOP_WORDS = new Set(
  "a an and are as at be but by for from has have he her his i in is it its of on or our she so that the their them they this to was we were what when which who will with you your".split(
    " ",
  ),
);

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  letters: number;
  digits: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  uniqueWords: number;
  averageWordLength: number;
  longestWord: string;
  readingTime: string;
  speakingTime: string;
  topWords: { word: string; count: number }[];
}

export function analyze(text: string, opts: { readingWpm?: number; speakingWpm?: number } = {}): TextStats {
  const w = words(text);
  const lower = w.map((x) => x.toLowerCase());
  const freq = new Map<string, number>();
  for (const x of lower) if (!STOP_WORDS.has(x) && !/^\d+$/.test(x)) freq.set(x, (freq.get(x) ?? 0) + 1);
  return {
    words: w.length,
    characters: graphemes(text),
    charactersNoSpaces: graphemes(text.replace(/\s/g, "")),
    letters: (text.match(/\p{L}/gu) ?? []).length,
    digits: (text.match(/\p{Nd}/gu) ?? []).length,
    sentences: sentences(text),
    paragraphs: paragraphs(text),
    lines: lines(text).total,
    uniqueWords: new Set(lower).size,
    averageWordLength: w.length ? Math.round((w.reduce((n, x) => n + [...x].length, 0) / w.length) * 10) / 10 : 0,
    longestWord: w.reduce((a, b) => ([...b].length > [...a].length ? b : a), ""),
    readingTime: duration(w.length, opts.readingWpm ?? 238).label,
    speakingTime: duration(w.length, opts.speakingWpm ?? 150).label,
    topWords: [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([word, count]) => ({ word, count })),
  };
}

/** Words immediately repeated, e.g. "the the". Returns each with its line number. */
export function duplicateWords(text: string): { word: string; line: number }[] {
  const out: { word: string; line: number }[] = [];
  text.split(/\r?\n/).forEach((l, i) => {
    for (const m of l.matchAll(/\b([\p{L}\p{N}']+)\s+\1\b/giu)) out.push({ word: m[1], line: i + 1 });
  });
  return out;
}

/** Phrases of `size` words that occur at least `min` times, most frequent first. */
export function repeatedPhrases(text: string, size: number, min = 2): { phrase: string; count: number }[] {
  const w = words(text).map((x) => x.toLowerCase());
  const counts = new Map<string, number>();
  for (let i = 0; i + size <= w.length; i++) {
    const p = w.slice(i, i + size).join(" ");
    counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= min)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([phrase, count]) => ({ phrase, count }));
}
