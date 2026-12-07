import type { InputKind } from "@/lib/registry/types";

const KIND_LABEL: Record<InputKind, string> = {
  image: "Image", svg: "SVG", pdf: "PDF", text: "Text", json: "JSON", csv: "CSV", xml: "XML",
  yaml: "YAML", sql: "SQL", html: "HTML", markdown: "Markdown", audio: "Audio", video: "Video",
  zip: "ZIP", font: "Font", any: "Any file",
};

export function formatLabel(kinds: readonly InputKind[]): string | null {
  if (!kinds.length) return null;
  return kinds.slice(0, 2).map((k) => KIND_LABEL[k]).join(" · ");
}
