"use client";

import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import { IMAGE_SLUG_MAP } from "../images/image-slug-map";
import { imageTool } from "../images/image-tool";
import { socialImageTool } from "./social-image-tool";
import { SOCIAL_MANIFEST } from "./manifest";

const PRESETS = {
  "instagram-post-image": { w: 1080, h: 1080, title: "Instagram post" },
  "instagram-story-image": { w: 1080, h: 1920, title: "Instagram story" },
  "linkedin-banner-image": { w: 1584, h: 396, title: "LinkedIn banner" },
  "linkedin-post-image": { w: 1200, h: 627, title: "LinkedIn post" },
  "x-header-image": { w: 1500, h: 500, title: "X header" },
  "x-post-image": { w: 1200, h: 675, title: "X post" },
  "youtube-banner-image": { w: 2560, h: 1440, title: "YouTube banner" },
  "youtube-thumbnail-image": { w: 1280, h: 720, title: "YouTube thumbnail" },
  "og-image-maker": { w: 1200, h: 630, title: "Open Graph" },
  "profile-picture-maker": { w: 400, h: 400, title: "Profile picture" },
  "social-image-maker": { w: 1080, h: 1080, title: "Social square" },
  "social-image-resizer": { w: 1080, h: 1080, title: "Social resize" },
} as const;

const tools: Record<string, ToolComponent> = {
  "caption-formatter": textTool({ run: (t) => t.replace(/\s+/g, " ").trim(), sample: "  hello   world  " }),
  "hashtag-formatter": textTool({ run: (t) => t.split(/\s+/).map((w) => (w.startsWith("#") ? w : `#${w}`)).join(" "), sample: "launch product" }),
  "line-break-formatter": textTool({ run: (t) => t.replace(/\\n/g, "\n"), sample: "Line one\\nLine two" }),
  "thread-splitter": textTool({
    run: (t, o) => {
      const max = Number(o.max);
      const words = t.split(/\s+/);
      const chunks: string[] = [];
      let cur = "";
      for (const w of words) {
        if ((cur + " " + w).length > max) {
          chunks.push(cur.trim());
          cur = w;
        } else cur = (cur ? `${cur} ` : "") + w;
      }
      if (cur) chunks.push(cur.trim());
      return chunks.map((c, i) => `${i + 1}/${chunks.length}\n${c}`).join("\n\n---\n\n");
    },
    options: [{ type: "slider", key: "max", label: "Max chars", default: 280, min: 100, max: 500 }],
    sample: "Long post text…",
  }),
  "social-character-counter": textTool({
    run: (t) => `Characters: ${t.length}\nWords: ${t.trim().split(/\s+/).filter(Boolean).length}`,
    sample: "Post draft",
  }),
};

for (const slug of Object.keys(SOCIAL_MANIFEST)) {
  if (tools[slug]) continue;
  const preset = PRESETS[slug as keyof typeof PRESETS];
  if (preset) tools[slug] = socialImageTool(preset);
  else if (IMAGE_SLUG_MAP[slug]) tools[slug] = imageTool(IMAGE_SLUG_MAP[slug]);
}

for (const slug of Object.keys(SOCIAL_MANIFEST)) {
  if (!tools[slug]) throw new Error(`Missing social UI for ${slug}`);
}

export const SOCIAL_TOOLS: Record<string, ToolComponent> = tools;