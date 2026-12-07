/** Splits identifiers and prose into words: handles camelCase, acronyms, digits and separators. */
export function splitWords(input: string): string[] {
  return input
    .replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

/** Applies a converter to each line separately so multi-line input keeps its shape. */
export function perLine(fn: (line: string) => string) {
  return (text: string) => text.split("\n").map(fn).join("\n");
}

export const toCamel = perLine((l) =>
  splitWords(l)
    .map((w, i) => (i === 0 ? w.toLowerCase() : cap(w)))
    .join(""),
);
export const toPascal = perLine((l) => splitWords(l).map(cap).join(""));
const joined = (sep: string, upper = false) =>
  perLine((l) =>
    splitWords(l)
      .map((w) => (upper ? w.toUpperCase() : w.toLowerCase()))
      .join(sep),
  );
export const toSnake = joined("_");
export const toKebab = joined("-");
export const toConstant = joined("_", true);
export const toDot = joined(".");
export const toPath = joined("/");

export const toUpper = (s: string) => s.toUpperCase();
export const toLower = (s: string) => s.toLowerCase();

const SMALL_WORDS = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "if", "in", "nor", "of", "on", "or", "per", "so", "the", "to", "up", "via", "vs", "yet",
]);

/** Title Case for prose: keeps punctuation, lowercases minor words except first and last. */
export const toTitle = perLine((line) => {
  const words = [...line.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu)];
  let out = "";
  let last = 0;
  words.forEach((m, i) => {
    const w = m[0];
    const start = m.index;
    out += line.slice(last, start);
    const minor = i > 0 && i < words.length - 1 && SMALL_WORDS.has(w.toLowerCase());
    out += minor ? w.toLowerCase() : cap(w);
    last = start + w.length;
  });
  return out + line.slice(last);
});

/** Sentence case: lowercase, then capitalise the first letter of each sentence and the pronoun "I". */
export function toSentence(text: string): string {
  return text
    .toLowerCase()
    .replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, pre: string, ch: string) => pre + ch.toUpperCase())
    .replace(/\bi\b/g, "I");
}

export const CASES = {
  upper: { label: "UPPERCASE", fn: toUpper },
  lower: { label: "lowercase", fn: toLower },
  title: { label: "Title Case", fn: toTitle },
  sentence: { label: "Sentence case", fn: toSentence },
  camel: { label: "camelCase", fn: toCamel },
  pascal: { label: "PascalCase", fn: toPascal },
  snake: { label: "snake_case", fn: toSnake },
  kebab: { label: "kebab-case", fn: toKebab },
  constant: { label: "CONSTANT_CASE", fn: toConstant },
  dot: { label: "dot.case", fn: toDot },
  path: { label: "path/case", fn: toPath },
} as const;

export type CaseId = keyof typeof CASES;
