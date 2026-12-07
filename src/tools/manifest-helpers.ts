import type { InputKind, ToolMeta } from "@/lib/registry/types";

export interface ManifestEntry extends ToolMeta {
  /** Test file (relative to src/tools) that must exercise this tool's processing logic. */
  test: string;
}

const TEXT_STEPS = [
  "Paste or type text in the left pane, or open a text file.",
  "Adjust the options in the settings panel; the result updates as you type.",
  "Copy the output or download it as a file.",
];

/** Entry for a text-in, text-out tool from a family module. */
export function textEntry(test: string, description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry {
  return {
    test,
    description,
    accepts: ["text"] satisfies InputKind[],
    outputs: ["text"],
    processing: "main",
    privacy: "local",
    preview: true,
    download: true,
    steps: TEXT_STEPS,
    ...extra,
  };
}
