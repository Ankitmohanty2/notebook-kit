import { DEV_MANIFEST } from "./developer/manifest";
import { GENERATOR_MANIFEST } from "./generators/manifest";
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
import type { ToolComponent } from "./types";

type Loader = () => Promise<ToolComponent>;

/**
 * Registers every slug in a family's manifest against that family's UI module, which is
 * loaded on first use. Each family folder has one manifest and one UI module.
 */
function family(manifest: Record<string, unknown>, load: () => Promise<Record<string, ToolComponent>>): Record<string, Loader> {
  return Object.fromEntries(
    Object.keys(manifest).map((slug) => [
      slug,
      async () => {
        const tool = (await load())[slug];
        if (!tool) throw new Error(`Module does not export ${slug}`);
        return tool;
      },
    ]),
  );
}

/** Client-side code for each implemented tool, loaded on demand by slug. */
export const LOADERS: Record<string, Loader> = {
  ...family(TEXT_MANIFEST, () => import("./text/text-tools").then((m) => m.TEXT_TOOLS)),
  ...family(DEV_MANIFEST, () => import("./developer/dev-tools").then((m) => m.DEV_TOOLS)),
  ...family(GENERATOR_MANIFEST, () => import("./generators/generator-tools").then((m) => m.GENERATOR_TOOLS)),
  ...family(PDF_MANIFEST, () => import("./pdf/pdf-tools").then((m) => m.PDF_TOOLS)),
  ...family(DATA_MANIFEST, () => import("./data/data-tools").then((m) => m.DATA_TOOLS)),
  ...family(IMAGE_MANIFEST, () => import("./images/image-tools").then((m) => m.IMAGE_TOOLS)),
  ...family(UTIL_MANIFEST, () => import("./utilities/util-tools").then((m) => m.UTIL_TOOLS)),
  ...family(SECURITY_MANIFEST, () => import("./security/security-tools").then((m) => m.SECURITY_TOOLS)),
  ...family(FILES_MANIFEST, () => import("./files/file-tools").then((m) => m.FILES_TOOLS)),
  ...family(DESIGN_MANIFEST, () => import("./design/design-tools").then((m) => m.DESIGN_TOOLS)),
  ...family(BUSINESS_MANIFEST, () => import("./business/business-tools").then((m) => m.BUSINESS_TOOLS)),
  ...family(SOCIAL_MANIFEST, () => import("./social/social-tools").then((m) => m.SOCIAL_TOOLS)),
  ...family(MEDIA_MANIFEST, () => import("./media/media-tools").then((m) => m.MEDIA_TOOLS)),
};
