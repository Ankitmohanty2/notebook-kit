import { textEntry, type ManifestEntry } from "../manifest-helpers";
import { DEV_MORE_MANIFEST } from "./manifest-chunk";

const ENC = "developer/encoding.test.ts";
const JSON_T = "developer/json.test.ts";
const FMT = "developer/formatters.test.ts";

const json = (description: string, extra: Partial<ManifestEntry> = {}) =>
  textEntry(JSON_T, description, { accepts: ["json"], outputs: ["json"], ...extra });

export const DEV_MANIFEST: Record<string, ManifestEntry> = {
  base64: textEntry(ENC, "Encode text as Base64, including emoji and accents, with a URL-safe option.", { keywords: ["encode", "btoa"] }),
  "base64-decode": textEntry(ENC, "Decode Base64 or URL-safe Base64 back to text, with clear errors for bad input.", {
    keywords: ["atob", "decode"],
  }),
  "base32-encoder": textEntry(ENC, "Encode text to Base32 (RFC 4648) or decode it back; direction is detected for you."),
  "hex-encoder": textEntry(ENC, "Turn text into hexadecimal bytes, with your choice of separator."),
  "hex-decoder": textEntry(ENC, "Turn hexadecimal bytes back into text; ignores spaces, colons and 0x."),
  "binary-converter": textEntry(ENC, "Convert text to 8-bit binary and back."),
  "octal-converter": textEntry(ENC, "Convert text to octal byte values and back."),
  "ascii-converter": textEntry(ENC, "Convert text to decimal character codes and back."),
  "url-encoder": textEntry(ENC, "Percent-encode text for a URL query value or a whole URL.", { keywords: ["percent encoding", "encodeURIComponent"] }),
  "url-decoder": textEntry(ENC, "Decode percent-encoded URLs and query strings back to readable text."),
  "html-entities": textEntry(ENC, "Escape <, >, &, quotes and optionally all non-ASCII characters as HTML entities.", { accepts: ["text", "html"] }),
  "html-decode": textEntry(ENC, "Turn HTML entities like &amp; and &#x1F600; back into characters.", { accepts: ["text", "html"] }),
  rot13: textEntry(ENC, "Scramble or unscramble text with ROT13 or ROT47."),
  "morse-code": textEntry(ENC, "Translate text to Morse code and Morse back to text."),
  "code-point-converter": textEntry(ENC, "Show the Unicode code point of every character, or build text from code points."),
  "unicode-converter": textEntry(ENC, "Escape text as \\u sequences for JavaScript, Python or CSS, or unescape it."),
  "json-escape": textEntry(ENC, "Escape text so it can be pasted inside a JSON string.", { accepts: ["json", "text"] }),
  "json-unescape": textEntry(ENC, "Turn an escaped JSON string back into plain text.", { accepts: ["json", "text"] }),
  "regex-escape": textEntry(ENC, "Escape special characters so text matches literally in a regular expression."),

  "json-formatter": json("Format, minify and sort JSON or JSON Lines, with exact line and column for errors.", {
    keywords: ["beautify", "pretty print", "prettify"],
  }),
  "json-validator": json("Check that JSON is valid and see where it breaks, plus its size and depth.", { download: false, keywords: ["lint"] }),
  "json-minifier": json("Strip all whitespace from JSON to make it as small as possible."),
  "json-sort-keys": json("Sort object keys alphabetically at every level, keeping arrays in order."),
  "json-flatten": json("Turn nested JSON into flat dot.path keys."),
  "json-unflatten": json("Rebuild nested JSON from flat dot.path or bracket[0] keys."),
  "json-to-typescript": json("Generate TypeScript interfaces from a JSON sample, with optional and union types.", {
    outputs: ["typescript"],
    keywords: ["types", "interface", "ts"],
  }),

  "sql-formatter": textEntry(FMT, "Format SQL for Postgres, MySQL, SQLite, SQL Server and more.", {
    accepts: ["sql"],
    outputs: ["sql"],
    keywords: ["beautify", "pretty print"],
  }),
  "sql-minifier": textEntry(FMT, "Strip comments and whitespace from SQL, leaving string literals intact.", { accepts: ["sql"], outputs: ["sql"] }),
  "yaml-formatter": textEntry(FMT, "Re-indent and tidy YAML, optionally sorting keys, with errors that point to the line.", {
    accepts: ["yaml"],
    outputs: ["yaml"],
  }),
  "yaml-json": textEntry(FMT, "Convert YAML to JSON or JSON to YAML; the direction is detected automatically.", {
    accepts: ["yaml", "json"],
    outputs: ["json", "yaml"],
  }),
  "xml-formatter": textEntry(FMT, "Indent or minify XML, keeping short elements on one line.", { accepts: ["xml"], outputs: ["xml"] }),
  "xml-validator": textEntry(FMT, "Check that XML is well-formed and see the first problem with its line and column.", {
    accepts: ["xml"],
    download: false,
  }),
  "css-formatter": textEntry(FMT, "Format CSS with consistent indentation using Prettier.", { accepts: ["text"], outputs: ["css"], keywords: ["beautify"] }),
  "css-minifier": textEntry(FMT, "Minify CSS: remove comments and whitespace and shorten zero values.", { outputs: ["css"] }),
  "html-formatter": textEntry(FMT, "Format HTML, including inline CSS and scripts, using Prettier.", { accepts: ["html"], outputs: ["html"] }),
  "html-minifier": textEntry(FMT, "Minify HTML by removing comments and extra whitespace, keeping <pre> intact.", {
    accepts: ["html"],
    outputs: ["html"],
  }),

  "regex-tester": textEntry("developer/extras.test.ts", "Test a regular expression and see every match with its index.", { download: false }),
  "regex-match-extractor": textEntry("developer/extras.test.ts", "Pull out every substring that matches a regular expression."),
  "jwt-decoder": textEntry("developer/extras.test.ts", "Decode JWT header and payload, read claims with human-readable times, and verify HS256 signatures locally.", {
    download: false,
    steps: [
      "Paste the encoded JWT in the left pane.",
      "Review header, payload and claims; optional secret verifies HS256 in your browser.",
      "Nothing is uploaded — decoding uses Web Crypto when you verify.",
    ],
  }),
  "timestamp-converter": textEntry("developer/extras.test.ts", "Convert Unix timestamps and ISO dates in both directions."),
  "url-parser": textEntry("developer/extras.test.ts", "Split a URL into protocol, host, path, query and hash.", { download: false }),
  "hash-generator": textEntry("developer/extras.test.ts", "Hash text with SHA-1, SHA-256, SHA-384 or SHA-512 in your browser.", { keywords: ["checksum"] }),
  "diff-checker": textEntry("developer/extras.test.ts", "Line diff between two texts, with + and − markers.", { keywords: ["compare"] }),
  "query-string-parser": textEntry("developer/extras.test.ts", "Decode a query string into key=value lines."),
  "query-string-builder": textEntry("developer/extras.test.ts", "Build a query string from key=value lines."),
  "mime-lookup": textEntry("developer/extras.test.ts", "Look up common MIME types from a file extension."),
  ...DEV_MORE_MANIFEST,
};
