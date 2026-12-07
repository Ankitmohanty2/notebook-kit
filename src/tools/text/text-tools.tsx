"use client";

import { insightTool, type InsightToolConfig } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import { fancyToPlain, STYLES } from "./fancy";
import { findReplace, slugifyLines, smartQuotes, stripHtmlTags, visualizeWhitespace, type FindReplaceOptions } from "./misc";
import { analyze, duplicateWords, lines, repeatedPhrases } from "./stats";
import type { OptionSpec, ToolComponent } from "../types";
import { CASES, type CaseId, toCamel, toConstant, toDot, toKebab, toLower, toPascal, toPath, toSentence, toSnake, toTitle, toUpper } from "./case";
import { extractEmails, extractHashtags, extractMentions, extractNumbers, extractPhoneNumbers, extractUrls, type ExtractOptions } from "./extract";
import {
  addLineNumbers,
  removeDuplicateLines,
  removeEmptyLines,
  removeExtraSpaces,
  reverseLines,
  shuffleLines,
  sortLines,
  trimWhitespace,
  type SortMode,
} from "./lines";
import { cleanText, textDiff } from "./clean-diff";
import {
  formatMarkdown,
  htmlToMarkdown,
  markdownDiff,
  markdownLinks,
  markdownToHtml,
  markdownToc,
} from "./markdown";
import { ToolError } from "../types";

const splitPair = (input: string): [string, string] => {
  const i = input.search(/\n---\n/);
  if (i < 0) throw new ToolError("Put --- on its own line between the “before” and “after” texts.");
  return [input.slice(0, i), input.slice(i + 5)];
};

const MD_SAMPLE = `# Hello\n\nVisit [Notebook Kit](https://example.com) for **tools**.`;

const PROSE_SAMPLE = `the quick brown fox jumps over the lazy dog.
user account settings
XMLHttpRequest handler v2`;

const caseTool = (fn: (s: string) => string) => textTool({ run: fn, sample: PROSE_SAMPLE });

const EXTRACT_OPTIONS: OptionSpec[] = [
  { type: "toggle", key: "unique", label: "Remove duplicates", default: true },
  { type: "toggle", key: "sort", label: "Sort results", default: false },
];

const extractTool = (fn: (t: string, o: ExtractOptions) => string, sample: string) =>
  textTool<ExtractOptions & Record<string, boolean>>({ run: fn, options: EXTRACT_OPTIONS, sample, outputLabel: "Found" });

const ARTICLE_SAMPLE = `Notebook Kit runs every tool in your browser. Files you open are read by this tab and never uploaded.

That makes it fast for small jobs, like counting words in a draft. It also means the tools keep working on a train with no signal. Mr. Smith tested it on a long trip and it worked well.`;

function countTool(kind: "words" | "characters" | "paragraphs" | "sentences"): InsightToolConfig {
  return {
    run: (t) => {
      const s = analyze(t);
      const primary = {
        words: { label: "Words", value: s.words },
        characters: { label: "Characters", value: s.characters },
        paragraphs: { label: "Paragraphs", value: s.paragraphs },
        sentences: { label: "Sentences", value: s.sentences },
      }[kind];
      const rest = [
        { label: "Words", value: s.words },
        { label: "Characters", value: s.characters },
        { label: "No spaces", value: s.charactersNoSpaces },
        { label: "Sentences", value: s.sentences },
        { label: "Paragraphs", value: s.paragraphs },
        { label: "Reading time", value: s.readingTime },
      ].filter((m) => m.label !== primary.label);
      return { metrics: [primary, ...rest], summary: `${primary.value} ${primary.label.toLowerCase()}` };
    },
    sample: ARTICLE_SAMPLE,
  };
}

const LINES_SAMPLE = `banana
apple
cherry

apple
Banana
date`;

export const TEXT_TOOLS: Record<string, ToolComponent> = {
  "case-converter": textTool<{ mode: CaseId }>({
    run: (s, o) => CASES[o.mode].fn(s),
    options: [
      {
        type: "select",
        key: "mode",
        label: "Convert to",
        default: "title",
        choices: Object.entries(CASES).map(([value, c]) => ({ value, label: c.label })),
      },
    ],
    sample: PROSE_SAMPLE,
  }),
  uppercase: caseTool(toUpper),
  lowercase: caseTool(toLower),
  "title-case": caseTool(toTitle),
  "sentence-case": caseTool(toSentence),
  "camel-case": caseTool(toCamel),
  "pascal-case": caseTool(toPascal),
  "snake-case": caseTool(toSnake),
  "kebab-case": caseTool(toKebab),
  "constant-case": caseTool(toConstant),
  "dot-case": caseTool(toDot),
  "path-case": caseTool(toPath),

  "remove-duplicate-lines": textTool<{ caseSensitive: boolean; trim: boolean; keepEmpty: boolean }>({
    run: removeDuplicateLines,
    options: [
      { type: "toggle", key: "caseSensitive", label: "Case sensitive", default: true },
      { type: "toggle", key: "trim", label: "Ignore leading/trailing spaces", default: true },
      { type: "toggle", key: "keepEmpty", label: "Keep blank lines", default: false },
    ],
    sample: LINES_SAMPLE,
  }),
  "remove-empty-lines": textTool<{ whitespaceIsEmpty: boolean }>({
    run: removeEmptyLines,
    options: [{ type: "toggle", key: "whitespaceIsEmpty", label: "Treat whitespace-only lines as empty", default: true }],
    sample: LINES_SAMPLE,
  }),
  "remove-extra-spaces": textTool<{ collapseBlankLines: boolean }>({
    run: removeExtraSpaces,
    options: [{ type: "toggle", key: "collapseBlankLines", label: "Collapse repeated blank lines", default: true }],
    sample: "  Too    many   spaces\there.  \n\n\n\nAnd   blank lines.  ",
  }),
  "trim-whitespace": textTool<{ mode: "both" | "start" | "end" }>({
    run: trimWhitespace,
    options: [
      {
        type: "select",
        key: "mode",
        label: "Trim",
        segmented: true,
        default: "both",
        choices: [
          { value: "both", label: "Both" },
          { value: "start", label: "Start" },
          { value: "end", label: "End" },
        ],
      },
    ],
    sample: "   indented line   \n\ttabbed line\t\n  both  ",
  }),
  "reverse-lines": textTool({ run: reverseLines, sample: "first\nsecond\nthird" }),
  "shuffle-lines": textTool({ run: shuffleLines, rerunLabel: "Shuffle again", sample: "one\ntwo\nthree\nfour\nfive" }),
  "sort-lines": textTool<{ mode: SortMode; descending: boolean; caseSensitive: boolean; unique: boolean; removeEmpty: boolean }>({
    run: sortLines,
    options: [
      {
        type: "select",
        key: "mode",
        label: "Order",
        default: "natural",
        choices: [
          { value: "natural", label: "Natural (2 before 10)" },
          { value: "alpha", label: "Alphabetical" },
          { value: "length", label: "Line length" },
        ],
      },
      { type: "toggle", key: "descending", label: "Descending", default: false },
      { type: "toggle", key: "caseSensitive", label: "Case sensitive", default: false },
      { type: "toggle", key: "unique", label: "Remove duplicates", default: false },
      { type: "toggle", key: "removeEmpty", label: "Remove blank lines", default: true },
    ],
    sample: "item10\nitem2\nItem1\nbanana\napple",
  }),
  "line-numbers": textTool<{ start: number; separator: string; pad: boolean; skipEmpty: boolean }>({
    run: addLineNumbers,
    options: [
      { type: "number", key: "start", label: "Start at", default: 1, step: 1 },
      { type: "text", key: "separator", label: "Separator", default: ". ", maxLength: 10 },
      { type: "toggle", key: "pad", label: "Align numbers", default: true },
      { type: "toggle", key: "skipEmpty", label: "Skip blank lines", default: false },
    ],
    sample: LINES_SAMPLE,
  }),

  "slug-generator": textTool<{ separator: string; lowercase: boolean; maxLength: number }>({
    run: slugifyLines,
    options: [
      {
        type: "select",
        key: "separator",
        label: "Separator",
        segmented: true,
        default: "-",
        choices: [
          { value: "-", label: "Hyphen -" },
          { value: "_", label: "Underscore _" },
          { value: ".", label: "Dot ." },
        ],
      },
      { type: "toggle", key: "lowercase", label: "Lowercase", default: true },
      { type: "number", key: "maxLength", label: "Max length", default: 0, min: 0, step: 1, hint: "0 means no limit." },
    ],
    sample: "10 Tips & Tricks for Crème Brûlée!\nWhat’s new in 2027?",
  }),
  "strip-html-tags": textTool<{ keepLineBreaks: boolean; decode: boolean }>({
    run: stripHtmlTags,
    options: [
      { type: "toggle", key: "keepLineBreaks", label: "Keep paragraph breaks", default: true },
      { type: "toggle", key: "decode", label: "Decode entities like &amp;", default: true },
    ],
    sample: "<h1>Release notes</h1>\n<p>Faster <b>exports</b> &amp; fixes.</p>\n<script>track()</script>\n<ul><li>One</li><li>Two</li></ul>",
    inputLabel: "HTML",
    accept: ".html,.htm,.xml,.txt,text/html",
    note: "Tags are removed as text; the HTML is never rendered or run.",
  }),
  "smart-quotes": textTool<{ dashes: boolean; ellipsis: boolean }>({
    run: smartQuotes,
    options: [
      { type: "toggle", key: "dashes", label: "Convert -- and --- to dashes", default: true },
      { type: "toggle", key: "ellipsis", label: "Convert ... to …", default: true },
    ],
    sample: `"It's done," she said -- finally... 'Nice.'`,
  }),
  "whitespace-visualizer": textTool({
    run: visualizeWhitespace,
    sample: "tab\tseparated  and  double spaced \u200Bhidden\u00A0nbsp\nnext line ",
    note: "· space   → tab   ¶ line break   ⍽ non-breaking space   ⟨U+…⟩ zero-width character",
  }),
  "find-replace": textTool<FindReplaceOptions & Record<string, string | boolean>>({
    run: (t, o) => findReplace(t, o).output,
    options: [
      { type: "text", key: "find", label: "Find", default: "" },
      { type: "text", key: "replace", label: "Replace with", default: "" },
      { type: "toggle", key: "caseSensitive", label: "Match case", default: false },
      { type: "toggle", key: "wholeWord", label: "Whole words only", default: false },
      { type: "toggle", key: "regex", label: "Regular expression", default: false, hint: "Use $1 or $<name> for groups." },
    ],
    sample: "The colour of the sky. Colour me surprised.",
  }),

  ...Object.fromEntries(
    (
      [
        ["bold-text-generator", "bold"],
        ["italic-text-generator", "italic"],
        ["cursive-text-generator", "script"],
        ["bubble-text", "bubble"],
        ["small-caps-text", "smallCaps"],
        ["strikethrough-text", "strikethrough"],
        ["upside-down-text", "upsideDown"],
      ] as const
    ).map(([slug, style]) => [
      slug,
      textTool({
        run: STYLES[style].convert,
        sample: "Hello world 123",
        note: "These are Unicode characters, so they paste anywhere plain text goes. Screen readers may read them letter by letter.",
      }),
    ]),
  ),
  "fancy-text-generator": insightTool({
    run: (t) => ({ rows: Object.values(STYLES).map((s) => ({ label: s.label, value: s.convert(t) })) }),
    sample: "Notebook Kit",
    resultsLabel: "Styles",
  }),
  "fancy-to-plain-text": textTool({ run: fancyToPlain, sample: "𝐁𝐨𝐥𝐝 𝘪𝘵𝘢𝘭𝘪𝘤 ⓑⓤⓑⓑⓛⓔ ꜱᴍᴀʟʟ ᴄᴀᴘꜱ" }),

  "word-counter": insightTool(countTool("words")),
  "character-counter": insightTool(countTool("characters")),
  "line-counter": insightTool({
    run: (t) => {
      const l = lines(t);
      return { metrics: [{ label: "Lines", value: l.total }, { label: "Non-empty", value: l.nonEmpty }, { label: "Empty", value: l.total - l.nonEmpty }] };
    },
    sample: LINES_SAMPLE,
  }),
  "paragraph-counter": insightTool(countTool("paragraphs")),
  "sentence-counter": insightTool(countTool("sentences")),
  "reading-time": insightTool<{ wpm: number }>({
    run: (t, o) => {
      const s = analyze(t, { readingWpm: o.wpm });
      return {
        metrics: [
          { label: "Reading time", value: s.readingTime, hint: `at ${o.wpm} words/min` },
          { label: "Speaking time", value: s.speakingTime, hint: "at 150 words/min" },
          { label: "Words", value: s.words },
        ],
      };
    },
    options: [{ type: "slider", key: "wpm", label: "Reading speed", default: 238, min: 100, max: 500, step: 2, unit: " wpm" }],
    sample: ARTICLE_SAMPLE,
  }),
  "text-analyzer": insightTool({
    run: (t) => {
      const s = analyze(t);
      return {
        metrics: [
          { label: "Words", value: s.words },
          { label: "Characters", value: s.characters },
          { label: "Sentences", value: s.sentences },
          { label: "Paragraphs", value: s.paragraphs },
          { label: "Unique words", value: s.uniqueWords },
          { label: "Avg word length", value: s.averageWordLength },
          { label: "Reading time", value: s.readingTime },
          { label: "Speaking time", value: s.speakingTime },
          { label: "Longest word", value: s.longestWord || "–" },
        ],
        table: { caption: "Most frequent words (excluding common words)", columns: ["Word", "Count"], rows: s.topWords.map((w) => [w.word, w.count]) },
      };
    },
    sample: ARTICLE_SAMPLE,
  }),
  "duplicate-word-finder": insightTool({
    run: (t) => {
      const found = duplicateWords(t);
      return {
        table: { caption: "Repeated words", columns: ["Word", "Line"], rows: found.map((f) => [`${f.word} ${f.word}`, f.line]) },
        empty: "No doubled words found.",
        summary: `${found.length} doubled word${found.length === 1 ? "" : "s"}`,
      };
    },
    sample: "This is is a test.\nWe went to the the shop.",
  }),
  "repeated-phrase-finder": insightTool<{ size: number; min: number }>({
    run: (t, o) => {
      const found = repeatedPhrases(t, o.size, o.min).slice(0, 100);
      return {
        table: { caption: `Phrases of ${o.size} words`, columns: ["Phrase", "Times"], rows: found.map((f) => [f.phrase, f.count]) },
        empty: "No repeated phrases at this length.",
        summary: `${found.length} repeated phrase${found.length === 1 ? "" : "s"}`,
      };
    },
    options: [
      { type: "slider", key: "size", label: "Phrase length", default: 3, min: 2, max: 8, unit: " words" },
      { type: "slider", key: "min", label: "Minimum repeats", default: 2, min: 2, max: 10 },
    ],
    sample: "At the end of the day we ship. At the end of the day we learn. At the end of it all, we rest.",
  }),

  "extract-emails": extractTool(extractEmails, "Contact ann@example.com or sales@shop.co.uk. Reply to ANN@example.com."),
  "extract-urls": extractTool(extractUrls, "Docs at https://example.com/docs, mirror (https://mirror.example.org/x) and www.site.dev."),
  "extract-hashtags": extractTool(extractHashtags, "Shipping day! #launch #TypeScript #launch #buildinpublic"),
  "extract-mentions": extractTool(extractMentions, "Thanks @ann and @dev_team for the review, cc @ann."),
  "extract-numbers": extractTool(extractNumbers, "Order 1,250 units at 3.75 each, minus -40 discount, by 2027."),
  "extract-phone-numbers": extractTool(extractPhoneNumbers, "Office +1 (555) 123-4567, fax 555.123.9999, UK 020 7946 0958."),

  "markdown-to-html": textTool({
    run: markdownToHtml,
    sample: MD_SAMPLE,
    output: { extension: "html", mime: "text/html" },
    accept: ".md,.markdown,text/markdown",
  }),
  "markdown-preview": textTool({
    run: markdownToHtml,
    sample: MD_SAMPLE,
    renderExtra: (html) => <div className="prose prose-sm max-w-none border-t-2 border-ink p-4" dangerouslySetInnerHTML={{ __html: html }} />,
    accept: ".md,.markdown,text/markdown",
  }),
  "markdown-formatter": textTool({ run: formatMarkdown, sample: MD_SAMPLE, accept: ".md,.markdown" }),
  "markdown-toc": textTool({ run: markdownToc, sample: "# Intro\n\n## Setup\n\n## Usage\n", accept: ".md" }),
  "markdown-link-extractor": textTool({ run: markdownLinks, sample: MD_SAMPLE }),
  "markdown-diff": textTool({
    run: (i) => markdownDiff(...splitPair(i)),
    sample: "# Old\n\nline\n---\n# New\n\nline two\n",
    inputLabel: "Before and after (---)",
  }),
  "markdown-editor": textTool({
    run: markdownToHtml,
    sample: MD_SAMPLE,
    inputLabel: "Markdown",
    outputLabel: "HTML",
    renderExtra: (html) => <div className="border-t-2 border-ink p-4 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />,
    accept: ".md,.markdown",
  }),
  "html-to-markdown": textTool({
    run: htmlToMarkdown,
    sample: "<h1>Title</h1><p>Read <a href=\"https://example.com\">more</a>.</p>",
    accept: ".html,text/html",
  }),
  "text-cleaner": textTool({ run: cleanText, sample: "  messy   text  \n\n  second line  " }),
  "text-diff": textTool({
    run: (i) => textDiff(...splitPair(i)),
    sample: "alpha\nbeta\n---\nalpha\ngamma\n",
    inputLabel: "Before and after (---)",
  }),
};
