import type { InputKind } from "@/lib/registry/types";
import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "files/files.test.ts";

const file = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  test: TEST,
  description,
  accepts: ["any"] satisfies InputKind[],
  outputs: ["text"],
  processing: "main",
  privacy: "local",
  preview: true,
  download: true,
  steps: ["Add one or more files.", "Adjust options and run.", "Download or copy the result."],
  ...extra,
});

export const FILES_MANIFEST: Record<string, ManifestEntry> = {
  "zip-create": file("Pack files into a ZIP archive locally."),
  "zip-tool": file("Create or extract ZIP archives without uploading them."),
  "zip-browser": file("List every file inside a ZIP and preview text entries.", { download: false }),
  "hex-viewer": file("Inspect any file as a hex dump with ASCII.", { download: false, outputs: ["text"] }),
  "file-inspector": file("Kind, size, MIME and SHA-256 for any file.", { download: false, outputs: ["text"] }),
  "file-compare": file("See whether two files are identical via SHA-256.", { outputs: ["text"], download: false }),
  "file-type-detector": file("Detect type from magic bytes and extension.", { download: false, outputs: ["text"] }),
  "file-size-analyzer": file("Sort files by size and see totals.", { download: false, outputs: ["text"] }),
  "folder-inspector": file("Summarise a dropped folder: counts, sizes and extensions.", { download: false, outputs: ["text"] }),
  "batch-rename": file("Preview rename rules like {name}-{nn} before applying.", { outputs: ["text"] }),
  "duplicate-files": file("Find duplicate names in a file list.", { download: false, outputs: ["text"] }),
  "batch-images": file("Resize, convert and compress many images to a ZIP.", { accepts: ["image", "any"] }),
};