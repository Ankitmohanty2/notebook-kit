import { diffLines } from "diff";
import { removeExtraSpaces, trimWhitespace } from "./lines";

export function cleanText(input: string): string {
  const trimmed = trimWhitespace(input, { mode: "both" });
  return removeExtraSpaces(trimmed, { collapseBlankLines: true }).trim();
}

export function textDiff(before: string, after: string): string {
  const parts = diffLines(before, after);
  return parts
    .map((p) => {
      const prefix = p.added ? "+ " : p.removed ? "- " : "  ";
      return p.value
        .split(/\r?\n/)
        .filter((l, i, a) => l.length > 0 || i < a.length - 1)
        .map((l) => prefix + l)
        .join("\n");
    })
    .join("");
}