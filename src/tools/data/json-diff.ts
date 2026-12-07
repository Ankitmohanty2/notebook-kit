import { diffJson } from "diff";
import { ToolError } from "../types";

export function jsonDiff(leftText: string, rightText: string): string {
  let left: unknown;
  let right: unknown;
  try {
    left = JSON.parse(leftText);
  } catch {
    throw new ToolError("The left side isn’t valid JSON.");
  }
  try {
    right = JSON.parse(rightText);
  } catch {
    throw new ToolError("The right side isn’t valid JSON.");
  }
  const parts = diffJson(left as object, right as object);
  if (!parts.some((p: { added?: boolean; removed?: boolean }) => p.added || p.removed)) return "No differences.";
  return parts.map((p: { added?: boolean; removed?: boolean; value: string }) => `${p.added ? "+ " : p.removed ? "- " : "  "}${p.value.trimEnd()}`).join("");
}