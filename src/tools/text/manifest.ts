import { textEntry, type ManifestEntry } from "../manifest-helpers";

const CASE = "text/case.test.ts";
const LINES = "text/lines.test.ts";
const EXTRACT = "text/extract.test.ts";
const MISC = "text/misc.test.ts";
const STATS = "text/stats.test.ts";

export const TEXT_MANIFEST: Record<string, ManifestEntry> = {
  "case-converter": textEntry(CASE, "Switch text between UPPER, lower, Title, Sentence, camel, snake, kebab and more.", {
    keywords: ["capitalize", "capitalise", "change case"],
  }),
  uppercase: textEntry(CASE, "Turn every letter into a capital, including accented letters."),
  lowercase: textEntry(CASE, "Turn every letter into lowercase, including accented letters."),
  "title-case": textEntry(CASE, "Capitalise each word for headlines, keeping short words like “of” and “the” lowercase.", {
    keywords: ["headline", "capitalize"],
  }),
  "sentence-case": textEntry(CASE, "Lowercase everything, then capitalise the start of each sentence."),
  "camel-case": textEntry(CASE, "Turn words or identifiers into camelCase, one line at a time.", { keywords: ["variable", "identifier"] }),
  "pascal-case": textEntry(CASE, "Turn words or identifiers into PascalCase, one line at a time.", { keywords: ["class name", "identifier"] }),
  "snake-case": textEntry(CASE, "Turn words or identifiers into snake_case, one line at a time.", { keywords: ["underscore", "identifier"] }),
  "kebab-case": textEntry(CASE, "Turn words or identifiers into kebab-case for URLs and CSS classes.", { keywords: ["dash", "hyphen"] }),
  "constant-case": textEntry(CASE, "Turn words into CONSTANT_CASE for environment variables and constants.", {
    keywords: ["screaming snake", "env"],
  }),
  "dot-case": textEntry(CASE, "Turn words or identifiers into dot.case, one line at a time."),
  "path-case": textEntry(CASE, "Turn words or identifiers into path/case, one line at a time."),

  "remove-duplicate-lines": textEntry(LINES, "Delete repeated lines and keep the first of each, with case and whitespace options.", {
    keywords: ["dedupe", "unique lines"],
  }),
  "remove-empty-lines": textEntry(LINES, "Delete blank lines, including lines that only contain spaces."),
  "remove-extra-spaces": textEntry(LINES, "Collapse runs of spaces and tabs, trim lines and squeeze repeated blank lines."),
  "trim-whitespace": textEntry(LINES, "Remove leading and/or trailing whitespace from every line."),
  "reverse-lines": textEntry(LINES, "Flip the order of lines so the last comes first."),
  "shuffle-lines": textEntry(LINES, "Put lines in a random order using your browser’s secure random generator.", {
    keywords: ["randomize", "random order"],
  }),
  "sort-lines": textEntry(LINES, "Sort lines alphabetically, naturally (2 before 10) or by length, ascending or descending.", {
    keywords: ["alphabetize", "order"],
  }),
  "line-numbers": textEntry(LINES, "Prefix each line with its number, with a custom start and separator."),

  "slug-generator": textEntry(MISC, "Turn titles into clean URL slugs, folding accents and dropping punctuation.", {
    keywords: ["url", "permalink", "seo"],
  }),
  "strip-html-tags": textEntry(MISC, "Remove HTML tags, scripts and comments and keep the readable text.", { accepts: ["html", "text"] }),
  "smart-quotes": textEntry(MISC, "Turn straight quotes into curly ones, and -- into proper dashes.", { keywords: ["typography", "curly quotes"] }),
  "whitespace-visualizer": textEntry(MISC, "Reveal spaces, tabs, line breaks and invisible zero-width characters.", {
    keywords: ["invisible", "zero width", "hidden characters"],
  }),
  "find-replace": textEntry(MISC, "Find and replace text, with match case, whole words and regular expressions.", {
    keywords: ["regex", "search and replace"],
  }),

  "bold-text-generator": textEntry(MISC, "Write in 𝐛𝐨𝐥𝐝 Unicode letters that paste into bios and posts."),
  "italic-text-generator": textEntry(MISC, "Write in 𝘪𝘵𝘢𝘭𝘪𝘤 Unicode letters that paste into bios and posts."),
  "cursive-text-generator": textEntry(MISC, "Write in 𝒸𝓊𝓇𝓈𝒾𝓋𝑒 script letters that paste anywhere."),
  "bubble-text": textEntry(MISC, "Put letters and numbers in ⓑⓤⓑⓑⓛⓔⓢ."),
  "small-caps-text": textEntry(MISC, "Write in ꜱᴍᴀʟʟ ᴄᴀᴘꜱ Unicode letters."),
  "strikethrough-text": textEntry(MISC, "Cross out text with a combining strike line that works in plain-text fields."),
  "upside-down-text": textEntry(MISC, "Flip text upside down and back to front."),
  "fancy-text-generator": textEntry(MISC, "See your text in 16 Unicode styles at once and copy the one you like.", {
    keywords: ["font generator", "instagram fonts"],
    download: false,
  }),
  "fancy-to-plain-text": textEntry(MISC, "Turn bold, italic, bubble and other styled letters back into plain text."),

  "word-counter": textEntry(STATS, "Count words, characters, sentences and paragraphs as you type.", { download: false }),
  "character-counter": textEntry(STATS, "Count characters with and without spaces; emoji count as one.", { download: false }),
  "line-counter": textEntry(STATS, "Count total, empty and non-empty lines.", { download: false }),
  "paragraph-counter": textEntry(STATS, "Count paragraphs separated by blank lines.", { download: false }),
  "sentence-counter": textEntry(STATS, "Count sentences, without being fooled by “Mr.” or “e.g.”.", { download: false }),
  "reading-time": textEntry(STATS, "Estimate how long a text takes to read and to say out loud.", { download: false }),
  "text-analyzer": textEntry(STATS, "Words, sentences, unique words, reading time and the most used words.", {
    download: false,
    accepts: ["text", "markdown"],
  }),
  "duplicate-word-finder": textEntry(STATS, "Catch accidentally doubled words like “the the”, with line numbers.", { download: false }),
  "repeated-phrase-finder": textEntry(STATS, "Find phrases you use over and over, from 2 to 8 words long.", { download: false }),

  "extract-emails": textEntry(EXTRACT, "Pull every email address out of a block of text, de-duplicated."),
  "extract-urls": textEntry(EXTRACT, "Pull every web link out of text, without the trailing punctuation.", { keywords: ["links"] }),
  "extract-hashtags": textEntry(EXTRACT, "List every #hashtag in a post or document."),
  "extract-mentions": textEntry(EXTRACT, "List every @mention in a post or thread, ignoring email addresses."),
  "extract-numbers": textEntry(EXTRACT, "Pull out every number, including decimals, negatives and thousands separators."),
  "extract-phone-numbers": textEntry(EXTRACT, "Find phone numbers in common international and local formats."),

  "markdown-to-html": textEntry("text/markdown.test.ts", "Convert Markdown to sanitized HTML in your browser.", {
    accepts: ["text", "markdown"],
    outputs: ["html"],
  }),
  "markdown-preview": textEntry("text/markdown.test.ts", "Live preview of Markdown rendered as HTML.", {
    accepts: ["text", "markdown"],
    download: false,
  }),
  "markdown-formatter": textEntry("text/markdown.test.ts", "Normalize spacing and blank lines in Markdown.", { accepts: ["text", "markdown"] }),
  "markdown-toc": textEntry("text/markdown.test.ts", "Build a table of contents from # headings.", { accepts: ["text", "markdown"], download: false }),
  "markdown-link-extractor": textEntry("text/markdown.test.ts", "List every [text](url) link in a document.", { accepts: ["text", "markdown"] }),
  "markdown-diff": textEntry("text/markdown.test.ts", "Unified diff of two Markdown documents separated by ---", { accepts: ["text", "markdown"] }),
  "markdown-editor": textEntry("text/markdown.test.ts", "Write Markdown on the left and preview HTML on the right.", {
    accepts: ["text", "markdown"],
    download: false,
  }),
  "html-to-markdown": textEntry("text/markdown.test.ts", "Turn simple HTML into rough Markdown (headings, links, lists).", { accepts: ["html", "text"] }),
  "text-cleaner": textEntry("text/markdown.test.ts", "Trim lines and collapse extra spaces.", { keywords: ["normalize", "sanitize text"] }),
  "text-diff": textEntry("text/markdown.test.ts", "Line diff of two texts separated by --- on its own line."),
};
