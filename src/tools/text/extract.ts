export interface ExtractOptions {
  unique: boolean;
  sort: boolean;
}

function finish(matches: string[], opts: ExtractOptions, key: (s: string) => string = (s) => s): string {
  let list = matches;
  if (opts.unique) {
    const seen = new Set<string>();
    list = list.filter((m) => {
      const k = key(m);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  if (opts.sort) list = [...list].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return list.join("\n");
}

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/giu;
const HASHTAG = /(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu;
const MENTION = /(?<![\p{L}\p{N}_.@/])@[A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?/gu;
const NUMBER = /(?<![\p{L}\d.])[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][-+]?\d+)?(?![\p{L}\d])/gu;
const PHONE = /(?<![\d\w])(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d{2,4}(?:[\s.-]?\d{2,4}){1,3}(?![\d\w])/g;

/** Trailing punctuation that is almost never part of a URL in prose. */
function trimUrl(url: string): string {
  let u = url.replace(/[.,;:!?]+$/, "");
  // Drop an unbalanced closing bracket, e.g. "(see https://x.com/a)".
  while (/[)\]]$/.test(u)) {
    const open = u.endsWith(")") ? "(" : "[";
    const close = u.at(-1)!;
    if (u.split(open).length >= u.split(close).length) break;
    u = u.slice(0, -1);
  }
  return u;
}

export const extractEmails = (text: string, o: ExtractOptions) =>
  finish(text.match(EMAIL) ?? [], o, (s) => s.toLowerCase());
export const extractUrls = (text: string, o: ExtractOptions) => finish((text.match(URL_RE) ?? []).map(trimUrl), o);
export const extractHashtags = (text: string, o: ExtractOptions) =>
  finish(text.match(HASHTAG) ?? [], o, (s) => s.toLowerCase());
export const extractMentions = (text: string, o: ExtractOptions) =>
  finish(text.match(MENTION) ?? [], o, (s) => s.toLowerCase());
export const extractNumbers = (text: string, o: ExtractOptions) => finish(text.match(NUMBER) ?? [], o);
export const extractPhoneNumbers = (text: string, o: ExtractOptions) =>
  finish(
    (text.match(PHONE) ?? []).map((p) => p.trim()).filter((p) => p.replace(/\D/g, "").length >= 7),
    o,
    (s) => s.replace(/\D/g, ""),
  );
