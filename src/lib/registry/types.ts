export const CATEGORY_IDS = [
  "images",
  "pdf",
  "data",
  "developer",
  "text",
  "design",
  "files",
  "utilities",
  "business",
  "social",
  "security",
  "media",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Content kinds a tool can take as input. Used for filtering, search and file suggestions. */
export type InputKind =
  | "image"
  | "svg"
  | "pdf"
  | "text"
  | "json"
  | "csv"
  | "xml"
  | "yaml"
  | "sql"
  | "html"
  | "markdown"
  | "audio"
  | "video"
  | "zip"
  | "font"
  | "any";

export type ProcessingMode = "main" | "worker" | "server";
export type PrivacyMode = "local" | "network";
export type ToolStatus = "planned" | "in-progress" | "implemented" | "deprecated";

/** Shape of entries generated from the reference audit. */
export interface CatalogueEntry {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  categories: readonly CategoryId[];
  icon: string;
  accepts: readonly InputKind[];
  featuredIn: readonly CategoryId[];
}

/** Notebook Kit's own metadata for a tool; overrides catalogue defaults. */
export interface ToolMeta {
  name?: string;
  description?: string;
  keywords?: readonly string[];
  accepts?: readonly InputKind[];
  outputs?: readonly string[];
  processing?: ProcessingMode;
  privacy?: PrivacyMode;
  batch?: boolean;
  preview?: boolean;
  download?: boolean;
  /** Short how-to steps shown under the workspace. */
  steps?: readonly string[];
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  categories: readonly CategoryId[];
  icon: string;
  keywords: readonly string[];
  accepts: readonly InputKind[];
  outputs: readonly string[];
  processing: ProcessingMode;
  privacy: PrivacyMode;
  batch: boolean;
  preview: boolean;
  download: boolean;
  status: ToolStatus;
  featuredIn: readonly CategoryId[];
  steps: readonly string[];
}

export interface CategoryDefinition {
  id: CategoryId;
  index: number;
  label: string;
  title: string;
  description: string;
  icon: string;
}
