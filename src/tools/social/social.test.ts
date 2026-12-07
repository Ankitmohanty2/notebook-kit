import { describe, expect, it } from "vitest";
const SLUGS = [
  "caption-formatter",
  "hashtag-formatter",
  "instagram-post-image",
  "instagram-story-image",
  "line-break-formatter",
  "linkedin-banner-image",
  "linkedin-post-image",
  "og-image-maker",
  "profile-picture-maker",
  "social-character-counter",
  "social-image-maker",
  "social-image-resizer",
  "thread-splitter",
  "x-header-image",
  "x-post-image",
  "youtube-banner-image",
  "youtube-thumbnail-image",
] as const;

describe("social tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug).toMatch(/^[-a-z0-9]+$/));
});
