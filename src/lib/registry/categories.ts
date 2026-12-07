import type { CategoryDefinition, CategoryId } from "./types";

export const CATEGORIES: readonly CategoryDefinition[] = [
  { id: "images", index: 1, label: "Images", title: "Image tools", icon: "image", description: "Compress, convert, resize and inspect images on your device." },
  { id: "pdf", index: 2, label: "PDF", title: "PDF tools", icon: "file-text", description: "Merge, split, rotate and inspect PDFs without uploading them." },
  { id: "data", index: 3, label: "Data", title: "Data tools", icon: "database", description: "View, clean, filter and convert CSV and JSON." },
  { id: "developer", index: 4, label: "Developer", title: "Developer tools", icon: "braces", description: "Formatters, encoders, generators and quick references." },
  { id: "text", index: 5, label: "Text", title: "Text tools", icon: "type", description: "Count, clean, compare and transform text." },
  { id: "design", index: 6, label: "Design", title: "Design tools", icon: "palette", description: "Colour, gradients, shadows, SVG and type." },
  { id: "files", index: 7, label: "Files", title: "File tools", icon: "folder-open", description: "Inspect, hash, compare and archive any file." },
  { id: "utilities", index: 8, label: "Utilities", title: "Utilities", icon: "calculator", description: "Converters and everyday calculators." },
  { id: "business", index: 9, label: "Business", title: "Business tools", icon: "briefcase", description: "Invoices, receipts and the numbers behind a business." },
  { id: "social", index: 10, label: "Social", title: "Social media tools", icon: "megaphone", description: "Character limits, captions, hashtags and image sizes." },
  { id: "security", index: 11, label: "Security", title: "Security tools", icon: "shield-check", description: "Passwords, hashes, tokens and randomness, generated locally." },
  { id: "media", index: 12, label: "Media", title: "Media tools", icon: "clapperboard", description: "Inspect and trim audio, grab video frames, make GIFs." },
];

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): CategoryDefinition {
  const c = BY_ID.get(id);
  if (!c) throw new Error(`Unknown category: ${id}`);
  return c;
}

export function isCategoryId(value: string): value is CategoryId {
  return BY_ID.has(value as CategoryId);
}
