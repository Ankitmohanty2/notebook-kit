import { textEntry, type ManifestEntry } from "../manifest-helpers";
const TEST = "social/social.test.ts";

export const SOCIAL_MANIFEST: Record<string, ManifestEntry> = {
  "caption-formatter": textEntry(TEST, "Instagram-safe line breaks and tidy hashtags"),
  "hashtag-formatter": textEntry(TEST, "Turn words into clean, unique #CamelCase hashtags"),
  "instagram-post-image": textEntry(TEST, "Square posts"),
  "instagram-story-image": textEntry(TEST, "Stories and Reels covers with safe areas"),
  "line-break-formatter": textEntry(TEST, "Keep blank lines in Instagram and LinkedIn posts"),
  "linkedin-banner-image": textEntry(TEST, "Profile background banner"),
  "linkedin-post-image": textEntry(TEST, "Feed images and article covers"),
  "og-image-maker": textEntry(TEST, "Link-preview images for websites and blogs"),
  "profile-picture-maker": textEntry(TEST, "Square or round avatars from any photo"),
  "social-character-counter": textEntry(TEST, "Live limits for X, Instagram, LinkedIn, TikTok, YouTube, SEO and SMS"),
  "social-image-maker": textEntry(TEST, "Post images for every platform, photo, background, headline"),
  "social-image-resizer": textEntry(TEST, "Fit a photo to any platform size with safe areas"),
  "thread-splitter": textEntry(TEST, "Split long text into numbered posts for X, Threads, Bluesky or Mastodon"),
  "x-header-image": textEntry(TEST, "Profile header with avatar overlap guide"),
  "x-post-image": textEntry(TEST, "In-feed images that don’t get cropped"),
  "youtube-banner-image": textEntry(TEST, "Channel art with the TV/desktop/mobile safe area"),
  "youtube-thumbnail-image": textEntry(TEST, "Bold thumbnails with big readable text"),
};
