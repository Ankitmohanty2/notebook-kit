import { DEV_MANIFEST } from "./developer/manifest";
import { GENERATOR_MANIFEST } from "./generators/manifest";
import type { ManifestEntry } from "./manifest-helpers";
import { DATA_MANIFEST } from "./data/manifest";
import { IMAGE_MANIFEST } from "./images/manifest";
import { PDF_MANIFEST } from "./pdf/manifest";
import { TEXT_MANIFEST } from "./text/manifest";
import { UTIL_MANIFEST } from "./utilities/manifest";
import { SECURITY_MANIFEST } from "./security/manifest";
import { FILES_MANIFEST } from "./files/manifest";
import { DESIGN_MANIFEST } from "./design/manifest";
import { BUSINESS_MANIFEST } from "./business/manifest";
import { SOCIAL_MANIFEST } from "./social/manifest";
import { MEDIA_MANIFEST } from "./media/manifest";

export type { ManifestEntry };

/**
 * Tools that are actually implemented. A slug appears here only when its UI module is
 * registered in `loaders.ts` and its processing logic has tests; `registry.test.ts`
 * enforces both. Every other catalogue entry is shown as "Planned".
 */
export const TOOL_MANIFEST: Record<string, ManifestEntry> = {
  ...TEXT_MANIFEST,
  ...DEV_MANIFEST,
  ...GENERATOR_MANIFEST,
  ...PDF_MANIFEST,
  ...DATA_MANIFEST,
  ...IMAGE_MANIFEST,
  ...UTIL_MANIFEST,
  ...SECURITY_MANIFEST,
  ...FILES_MANIFEST,
  ...DESIGN_MANIFEST,
  ...BUSINESS_MANIFEST,
  ...SOCIAL_MANIFEST,
  ...MEDIA_MANIFEST,
};
