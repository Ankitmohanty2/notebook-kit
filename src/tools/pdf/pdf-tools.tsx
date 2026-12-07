"use client";

import type { OptionSpec, ToolComponent } from "../types";
import { pdfTool } from "./pdf-tool";
import { PDF_MANIFEST } from "./manifest";
import { PdfViewer } from "./viewer";

const pages = (label: string, def: string, hint = "Like 1-3, 5, 8- (8 to the end) or last."): OptionSpec => ({
  type: "text",
  key: "pages",
  label,
  default: def,
  hint,
  maxLength: 400,
});

const POSITION: OptionSpec = {
  type: "select",
  key: "position",
  label: "Position",
  default: "bottom-center",
  choices: [
    { value: "bottom-center", label: "Bottom centre" },
    { value: "bottom-right", label: "Bottom right" },
    { value: "bottom-left", label: "Bottom left" },
    { value: "top-center", label: "Top centre" },
    { value: "top-right", label: "Top right" },
    { value: "top-left", label: "Top left" },
  ],
};

const PAPER_CHOICES = [
  { value: "a4", label: "A4" },
  { value: "letter", label: "US Letter" },
  { value: "legal", label: "US Legal" },
  { value: "a3", label: "A3" },
  { value: "a5", label: "A5" },
];

const ALIGN = (key: string, label: string, def: string): OptionSpec => ({
  type: "select",
  key,
  label,
  default: def,
  segmented: true,
  choices: [
    { value: "left", label: "Left" },
    { value: "center", label: "Centre" },
    { value: "right", label: "Right" },
  ],
});

const INSPECT_NOTE = "The file is read in this tab; nothing in it is run or uploaded.";

export const PDF_TOOLS: Record<string, ToolComponent> = {
  "pdf-merge": pdfTool({
    op: "merge",
    action: "Merge PDFs",
    multiple: true,
    minFiles: 2,
    orderable: true,
    dropTitle: "Drop the PDFs to merge",
    dropSubtitle: "Add two or more, then put them in order.",
  }),
  "pdf-split": pdfTool({
    op: "split",
    action: "Split PDF",
    options: [
      {
        type: "select",
        key: "mode",
        label: "Split",
        default: "ranges",
        choices: [
          { value: "ranges", label: "By ranges (one file per range)" },
          { value: "every", label: "Every N pages" },
          { value: "each", label: "Every page into its own file" },
        ],
      },
      { type: "text", key: "ranges", label: "Ranges", default: "1-2, 3-", hint: "Used for “By ranges”, e.g. 1-3, 4-6, 7-.", maxLength: 400 },
      { type: "slider", key: "every", label: "Pages per file", default: 2, min: 1, max: 50, hint: "Used for “Every N pages”." },
    ],
  }),
  "pdf-extract": pdfTool({ op: "extract", action: "Extract pages", options: [pages("Pages to keep", "1")] }),
  "pdf-delete-pages": pdfTool({ op: "deletePages", action: "Delete pages", options: [pages("Pages to delete", "1")] }),
  "pdf-delete-blank": pdfTool({ op: "deletePages", action: "Remove pages", options: [pages("Page ranges to remove", "2-4")] }),
  "pdf-extract-odd-even": pdfTool({
    op: "oddEven",
    action: "Extract pages",
    options: [
      {
        type: "select",
        key: "which",
        label: "Keep",
        default: "odd",
        segmented: true,
        choices: [
          { value: "odd", label: "Odd (1, 3, 5…)" },
          { value: "even", label: "Even (2, 4, 6…)" },
        ],
      },
    ],
  }),
  "pdf-reverse": pdfTool({ op: "reverse", action: "Reverse pages" }),
  "pdf-rotate": pdfTool({
    op: "rotate",
    action: "Rotate pages",
    options: [
      {
        type: "select",
        key: "angle",
        label: "Turn",
        default: "90",
        segmented: true,
        choices: [
          { value: "90", label: "90° right" },
          { value: "180", label: "180°" },
          { value: "270", label: "90° left" },
        ],
      },
      pages("Pages", "", "Leave empty for every page, or e.g. 1, 3-5."),
    ],
  }),
  "pdf-duplicate": pdfTool({
    op: "duplicate",
    action: "Duplicate pages",
    options: [
      pages("Pages to copy", "1"),
      { type: "slider", key: "copies", label: "Copies of each", default: 1, min: 1, max: 20 },
      {
        type: "select",
        key: "placement",
        label: "Put copies",
        default: "after",
        segmented: true,
        choices: [
          { value: "after", label: "After the original" },
          { value: "end", label: "At the end" },
        ],
      },
    ],
  }),
  "pdf-reorder": pdfTool({
    op: "reorder",
    action: "Reorder pages",
    options: [
      { type: "text", key: "order", label: "New order", default: "2, 1", hint: "List pages in the order you want, e.g. 3, 1, 2 or 5-1.", maxLength: 1000 },
      { type: "toggle", key: "appendRest", label: "Keep unlisted pages", hint: "Adds pages you didn’t list at the end.", default: true },
    ],
  }),
  "pdf-interleave": pdfTool({
    op: "interleave",
    action: "Interleave",
    multiple: true,
    minFiles: 2,
    maxFiles: 2,
    orderable: true,
    slotLabels: ["Fronts", "Backs"],
    dropTitle: "Drop the front and back scans",
    dropSubtitle: "First the PDF of front sides, then the PDF of back sides.",
    options: [
      {
        type: "toggle",
        key: "reverseBacks",
        label: "Backs are in reverse order",
        hint: "Usual when you flip the whole stack and scan it again.",
        default: true,
      },
    ],
  }),
  "pdf-page-numbers": pdfTool({
    op: "pageNumbers",
    action: "Add page numbers",
    options: [
      {
        type: "select",
        key: "format",
        label: "Format",
        default: "{n}",
        choices: [
          { value: "{n}", label: "1" },
          { value: "Page {n}", label: "Page 1" },
          { value: "{n} / {total}", label: "1 / 10" },
          { value: "Page {n} of {total}", label: "Page 1 of 10" },
          { value: "- {n} -", label: "- 1 -" },
        ],
      },
      POSITION,
      { type: "number", key: "start", label: "Start at", default: 1, min: 0, step: 1 },
      { type: "slider", key: "size", label: "Text size", default: 10, min: 6, max: 24, unit: " pt" },
      { type: "toggle", key: "skipFirst", label: "Skip the first page", hint: "For cover pages; numbering starts on page 2.", default: false },
    ],
  }),
  "pdf-add-date": pdfTool({
    op: "addDate",
    action: "Add date",
    options: [
      {
        type: "select",
        key: "style",
        label: "Date format",
        default: "iso",
        choices: [
          { value: "iso", label: "2026-12-04" },
          { value: "long", label: "4 December 2026" },
          { value: "eu", label: "04/12/2026" },
          { value: "us", label: "12/04/2026" },
        ],
      },
      { type: "text", key: "text", label: "Custom text", hint: "Leave empty to use today’s date.", default: "", maxLength: 80 },
      { ...POSITION, default: "top-right" },
      { type: "slider", key: "size", label: "Text size", default: 10, min: 6, max: 24, unit: " pt" },
      pages("Pages", "", "Leave empty for every page."),
    ],
  }),
  "pdf-header-footer": pdfTool({
    op: "headerFooter",
    action: "Add header & footer",
    options: [
      { type: "text", key: "header", label: "Header", default: "{file}", maxLength: 120, group: "Text" },
      ALIGN("headerAlign", "Header alignment", "left"),
      { type: "text", key: "footer", label: "Footer", default: "Page {page} of {pages}", maxLength: 120, group: "Text" },
      ALIGN("footerAlign", "Footer alignment", "right"),
      { type: "slider", key: "size", label: "Text size", default: 9, min: 6, max: 20, unit: " pt" },
      { type: "toggle", key: "skipFirst", label: "Skip the first page", default: false },
    ],
    note: "Placeholders: {page}, {pages}, {date} and {file}.",
  }),
  "pdf-bates": pdfTool({
    op: "bates",
    action: "Add Bates numbers",
    multiple: true,
    orderable: true,
    dropTitle: "Drop one or more PDFs",
    dropSubtitle: "Numbering continues across files in the order listed.",
    options: [
      { type: "text", key: "prefix", label: "Prefix", default: "ACME-", maxLength: 40 },
      { type: "number", key: "start", label: "First number", default: 1, min: 0, step: 1 },
      { type: "slider", key: "digits", label: "Digits", default: 6, min: 1, max: 10 },
      { type: "text", key: "suffix", label: "Suffix", default: "", maxLength: 40 },
      { ...POSITION, default: "bottom-right" },
    ],
  }),
  "pdf-watermark": pdfTool({
    op: "watermark",
    action: "Add watermark",
    options: [
      { type: "text", key: "text", label: "Text", default: "CONFIDENTIAL", maxLength: 80 },
      { type: "slider", key: "size", label: "Size", default: 64, min: 12, max: 200, unit: " pt" },
      { type: "slider", key: "opacity", label: "Opacity", default: 20, min: 5, max: 100, unit: "%" },
      { type: "slider", key: "angle", label: "Angle", default: 45, min: -90, max: 90, unit: "°" },
      { type: "color", key: "color", label: "Colour", default: "#d92d20" },
      pages("Pages", "", "Leave empty for every page."),
    ],
    note: "The watermark is added as page content. It deters copying but anyone with a PDF editor can remove it.",
  }),
  "pdf-margins": pdfTool({
    op: "margins",
    action: "Add margins",
    options: [{ type: "slider", key: "mm", label: "Margin on every side", default: 15, min: 1, max: 60, unit: " mm" }],
    note: "Pages get bigger; the content isn’t scaled down.",
  }),
  "pdf-resize": pdfTool({
    op: "resize",
    action: "Resize pages",
    options: [
      { type: "select", key: "paper", label: "Paper size", default: "a4", choices: PAPER_CHOICES },
      {
        type: "select",
        key: "orientation",
        label: "Orientation",
        default: "auto",
        segmented: true,
        choices: [
          { value: "auto", label: "Match each page" },
          { value: "portrait", label: "Portrait" },
          { value: "landscape", label: "Landscape" },
        ],
      },
      { type: "slider", key: "marginMm", label: "Margin", default: 0, min: 0, max: 40, unit: " mm" },
    ],
    note: "Content is scaled to fit and centred. Links and form fields aren’t carried over.",
  }),
  "pdf-n-up": pdfTool({
    op: "nUp",
    action: "Combine pages",
    options: [
      {
        type: "select",
        key: "perSheet",
        label: "Pages per sheet",
        default: "2",
        segmented: true,
        choices: ["2", "4", "6", "9", "16"].map((v) => ({ value: v, label: v })),
      },
      { type: "select", key: "paper", label: "Sheet size", default: "a4", choices: PAPER_CHOICES },
      { type: "toggle", key: "borders", label: "Draw borders", default: false },
    ],
  }),
  "pdf-booklet": pdfTool({
    op: "booklet",
    action: "Make booklet",
    options: [
      {
        type: "select",
        key: "paper",
        label: "Sheet size",
        default: "auto",
        choices: [{ value: "auto", label: "Two pages side by side (original size)" }, ...PAPER_CHOICES.map((c) => ({ ...c, label: `${c.label} landscape` }))],
      },
    ],
  }),
  "pdf-compress": pdfTool({
    op: "compress",
    action: "Compress PDF",
    options: [
      {
        type: "select",
        key: "level",
        label: "Compression",
        default: "balanced",
        choices: [
          { value: "light", label: "Light: best quality (JPEG 85%, max 3000 px)" },
          { value: "balanced", label: "Balanced (JPEG 72%, max 2000 px)" },
          { value: "strong", label: "Strong: smallest (JPEG 55%, max 1400 px)" },
        ],
      },
      { type: "toggle", key: "removeMetadata", label: "Remove metadata", hint: "Author, app and XMP data.", default: false },
    ],
    note: "Large photos and scans are re-encoded as JPEG and objects are packed more tightly. Text and vector graphics are left untouched. If nothing gets smaller, you get the original back.",
  }),
  "pdf-inspector": pdfTool({
    op: "metadata",
    action: "Save changes",
    autoOnFiles: true,
    options: [
      { type: "text", key: "title", label: "Title", default: "", maxLength: 300, group: "Change" },
      { type: "text", key: "author", label: "Author", default: "", maxLength: 300, group: "Change" },
      { type: "text", key: "subject", label: "Subject", default: "", maxLength: 300, group: "Change" },
      { type: "text", key: "keywords", label: "Keywords", default: "", hint: "Comma-separated.", maxLength: 500, group: "Change" },
    ],
    note: "Current values are shown when you add a file. Fill in only the fields you want to change.",
  }),
  "pdf-remove-metadata": pdfTool({ op: "removeMetadata", action: "Remove metadata" }),
  "pdf-page-dimensions": pdfTool({ op: "pageDimensions", action: "Read", auto: true, note: INSPECT_NOTE }),
  "pdf-page-counter": pdfTool({
    op: "pageCounter",
    action: "Count",
    auto: true,
    multiple: true,
    dropTitle: "Drop one or more PDFs",
    note: INSPECT_NOTE,
  }),
  "pdf-version": pdfTool({ op: "version", action: "Check", auto: true, note: INSPECT_NOTE }),
  "pdf-fonts": pdfTool({ op: "fonts", action: "Read", auto: true, note: INSPECT_NOTE }),
  "pdf-color-space": pdfTool({ op: "colorSpaces", action: "Read", auto: true, note: INSPECT_NOTE }),
  "pdf-structure": pdfTool({ op: "structure", action: "Read", auto: true, note: INSPECT_NOTE }),
  "pdf-size-analyzer": pdfTool({ op: "sizeAnalyzer", action: "Analyse", auto: true, note: INSPECT_NOTE }),
  "pdf-attachments": pdfTool({ op: "attachments", action: "Read", auto: true, note: INSPECT_NOTE }),
  "pdf-images": pdfTool({
    op: "extractImages",
    action: "Extract images",
    options: [{ type: "slider", key: "minSide", label: "Skip images smaller than", default: 32, min: 1, max: 512, unit: " px" }],
    note: "JPEG images are saved exactly as stored; others are saved as PNG.",
  }),
  "pdf-flatten": pdfTool({ op: "flatten", action: "Flatten form" }),
  "images-to-pdf": pdfTool({
    op: "imagesToPdf",
    action: "Create PDF",
    input: "image",
    multiple: true,
    orderable: true,
    dropTitle: "Drop images here",
    dropSubtitle: "JPEG, PNG, WebP, GIF, BMP or AVIF; one page per image.",
    options: [
      { type: "select", key: "paper", label: "Page size", default: "a4", choices: [{ value: "fit", label: "Same as each image" }, ...PAPER_CHOICES] },
      {
        type: "select",
        key: "orientation",
        label: "Orientation",
        default: "auto",
        segmented: true,
        choices: [
          { value: "auto", label: "Match image" },
          { value: "portrait", label: "Portrait" },
          { value: "landscape", label: "Landscape" },
        ],
      },
      { type: "slider", key: "marginMm", label: "Margin", default: 10, min: 0, max: 40, unit: " mm" },
    ],
  }),
  "text-to-pdf": pdfTool({
    op: "textToPdf",
    action: "Create PDF",
    input: "text",
    options: [
      {
        type: "select",
        key: "font",
        label: "Font",
        default: "helvetica",
        segmented: true,
        choices: [
          { value: "helvetica", label: "Sans" },
          { value: "times", label: "Serif" },
          { value: "courier", label: "Mono" },
        ],
      },
      { type: "slider", key: "size", label: "Text size", default: 11, min: 6, max: 24, unit: " pt" },
      { type: "select", key: "paper", label: "Paper", default: "a4", choices: PAPER_CHOICES },
      { type: "slider", key: "marginMm", label: "Margins", default: 20, min: 5, max: 50, unit: " mm" },
    ],
    note: "Uses the built-in PDF fonts, which cover Western European characters. Others are replaced and listed.",
  }),
  "pdf-viewer": PdfViewer,
};

Object.assign(PDF_TOOLS, {
  "pdf-to-text": pdfTool({ op: "pdfToText", action: "Extract text", autoOnFiles: true }),
  "pdf-word-counter": pdfTool({ op: "pdfWordCounter", action: "Count words", autoOnFiles: true }),
  "markdown-to-pdf": pdfTool({
    op: "markdownToPdf",
    action: "Create PDF",
    input: "text",
    dropTitle: "Paste Markdown",
    options: [{ type: "select", key: "paper", label: "Paper", default: "a4", choices: PAPER_CHOICES }],
  }),
  "html-to-pdf": pdfTool({
    op: "htmlToPdf",
    action: "Create PDF",
    input: "text",
    dropTitle: "Paste HTML",
    options: [{ type: "select", key: "paper", label: "Paper", default: "a4", choices: PAPER_CHOICES }],
  }),
  "pdf-protect": pdfTool({ op: "pdfProtect", action: "Protect", note: "pdf-lib cannot encrypt PDFs in-browser." }),
  "pdf-unlock": pdfTool({ op: "pdfUnlock", action: "Unlock", note: "pdf-lib cannot decrypt PDFs in-browser." }),
  "pdf-restrict": pdfTool({ op: "pdfRestrict", action: "Restrict", note: "Unsupported in-browser." }),
  "pdf-change-password": pdfTool({ op: "pdfChangePassword", action: "Change password", note: "Unsupported in-browser." }),
  "docx-to-pdf": pdfTool({ op: "pdfProtect", action: "Convert", note: "DOCX conversion requires server-side tooling; paste text into Text to PDF instead." }),
  "pptx-to-pdf": pdfTool({ op: "pdfProtect", action: "Convert", note: "PPTX conversion is not available client-side." }),
});

for (const slug of Object.keys(PDF_MANIFEST)) {
  if (!PDF_TOOLS[slug as keyof typeof PDF_TOOLS]) {
    PDF_TOOLS[slug as keyof typeof PDF_TOOLS] = pdfTool({ op: "structure", action: "Inspect", autoOnFiles: true });
  }
}
