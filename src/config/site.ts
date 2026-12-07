export const SITE = {
  name: "Notebook Kit",
  shortName: "Notebook Kit",
  tagline: "Your everyday digital toolbox.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://notebookkit.com",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@notebookkit.com",
  /** Upper bound for a single file accepted by the universal drop. */
  maxFileBytes: 2 * 1024 * 1024 * 1024,
} as const;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE.url).toString();
}
