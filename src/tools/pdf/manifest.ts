import type { InputKind } from "@/lib/registry/types";
import type { ManifestEntry } from "../manifest-helpers";

const TEST = "pdf/pdf.test.ts";

const EDIT_STEPS = [
  "Drop a PDF, choose one, or paste it with Ctrl/⌘+V.",
  "Set the options in the settings panel.",
  "Press the action button, check the preview, then download the new PDF.",
];
const INSPECT_STEPS = ["Drop a PDF, choose one, or paste it with Ctrl/⌘+V.", "The report appears straight away."];

const pdf = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  test: TEST,
  description,
  accepts: ["pdf"] satisfies InputKind[],
  outputs: ["pdf"],
  processing: "worker",
  privacy: "local",
  preview: true,
  download: true,
  steps: EDIT_STEPS,
  ...extra,
});
const inspect = (description: string, extra: Partial<ManifestEntry> = {}) =>
  pdf(description, { outputs: [], download: false, steps: INSPECT_STEPS, ...extra });

export const PDF_MANIFEST: Record<string, ManifestEntry> = {
  "pdf-merge": pdf("Combine two or more PDFs into one, in the order you choose.", {
    keywords: ["combine", "join"],
    steps: ["Drop two or more PDFs.", "Use the arrows to put them in order.", "Press Merge PDFs and download the result."],
  }),
  "pdf-split": pdf("Split a PDF by page ranges, every N pages, or into single pages; download one by one or as a ZIP."),
  "pdf-extract": pdf("Pick pages (like 1-3, 7) and save them as a new PDF, in the order you list them."),
  "pdf-delete-pages": pdf("Remove the pages you don’t want and keep the rest."),
  "pdf-delete-blank": pdf("Drop page ranges like 2-4, 9 from a PDF."),
  "pdf-extract-odd-even": pdf("Save only the odd or only the even pages, e.g. to sort duplex scans."),
  "pdf-reverse": pdf("Flip the page order so the last page comes first."),
  "pdf-rotate": pdf("Turn all pages or chosen ones by 90° or 180°, without re-rendering anything."),
  "pdf-duplicate": pdf("Copy chosen pages, right after the original or at the end."),
  "pdf-reorder": pdf("Put pages in a new order by listing them, e.g. 3, 1, 2."),
  "pdf-interleave": pdf("Merge a PDF of front sides with a PDF of back sides into one correctly ordered document.", {
    steps: ["Drop the fronts PDF, then the backs PDF.", "Say whether the backs were scanned in reverse.", "Press Interleave and download."],
  }),
  "pdf-page-numbers": pdf("Number pages in the corner or centre you choose, with formats like “Page 1 of 10”."),
  "pdf-add-date": pdf("Stamp today’s date, or any text, on every page or chosen pages."),
  "pdf-header-footer": pdf("Add a header and footer with the file name, date and page numbers."),
  "pdf-bates": pdf("Stamp sequential legal numbers like ACME-000001 across one or more PDFs.", { keywords: ["legal", "discovery"] }),
  "pdf-watermark": pdf("Stamp text such as CONFIDENTIAL diagonally across pages, with your colour and opacity."),
  "pdf-margins": pdf("Add white space around every page for binding or notes."),
  "pdf-resize": pdf("Scale every page to A4, Letter, Legal, A3 or A5, centred."),
  "pdf-n-up": pdf("Print 2, 4, 6, 9 or 16 pages on each sheet to save paper."),
  "pdf-booklet": pdf("Rearrange pages for double-sided printing and folding into a booklet."),
  "pdf-compress": pdf("Shrink PDFs by re-encoding large images and packing objects tightly, with an honest before/after size.", {
    keywords: ["reduce size", "smaller", "optimize"],
    steps: ["Drop a PDF.", "Choose how strongly to compress.", "Press Compress PDF, compare the size, then download."],
  }),
  "pdf-inspector": pdf("See a PDF’s title, author, app and dates, and change them.", {
    steps: ["Drop a PDF; its current metadata appears.", "Fill in the fields you want to change.", "Press Save changes and download."],
  }),
  "pdf-remove-metadata": pdf("Strip author, app, dates and XMP metadata from a PDF before sharing it."),
  "pdf-page-dimensions": inspect("Exact size in mm and inches, paper name, orientation and rotation of every page."),
  "pdf-page-counter": inspect("Count pages in one or many PDFs, with paper sizes and orientation."),
  "pdf-version": inspect("Check the PDF version, encryption, tagging, fast web view and PDF/A."),
  "pdf-fonts": inspect("List the fonts a PDF uses and whether they’re embedded."),
  "pdf-color-space": inspect("See which colour spaces images use (RGB, CMYK, gray) and which annotations exist."),
  "pdf-structure": inspect("Version, pages, fonts, images, attachments, forms, bookmarks and JavaScript at a glance."),
  "pdf-size-analyzer": inspect("Find out what makes a PDF large: images, fonts, page content or attachments."),
  "pdf-attachments": inspect("List files embedded in a PDF and save them, without opening them.", { outputs: ["files"], download: true }),
  "pdf-images": pdf("Save the images embedded in a PDF: JPEGs exactly as stored, others as PNG.", { outputs: ["png", "jpg"] }),
  "pdf-flatten": pdf("Turn filled-in form fields into fixed page content that can’t be edited."),
  "images-to-pdf": pdf("Turn photos and images into a PDF, one per page, in the order you choose.", {
    accepts: ["image"],
    steps: ["Drop images.", "Put them in order and choose the page size.", "Press Create PDF and download."],
  }),
  "text-to-pdf": pdf("Turn plain text into a clean, paginated PDF.", {
    accepts: ["text"],
    processing: "worker",
    steps: ["Type, paste or open a text file.", "Choose font, size and paper.", "Press Create PDF and download."],
  }),
  "pdf-viewer": pdf("Read PDFs privately in your browser’s own viewer, with zoom, search and print.", {
    outputs: [],
    download: false,
    processing: "main",
    steps: ["Drop or choose a PDF.", "Use your browser’s viewer controls to zoom, search and print."],
  }),
  "docx-to-pdf": pdf("Convert Word documents (DOCX) to PDF with selectable text"),
  "html-to-pdf": pdf("Print sanitized HTML as a PDF via your browser"),
  "markdown-to-pdf": pdf("Print Markdown as a styled PDF (any language)"),
  "pdf-annotate": pdf("Highlight, underline, draw and comment"),
  "pdf-change-password": pdf("Replace the password or permissions of a protected PDF"),
  "pdf-compare": pdf("Side-by-side, overlay, blink and difference views with per-page change scores"),
  "pdf-crop": pdf("Trim page margins, with automatic white-space detection"),
  "pdf-editor": pdf("Add text, images and signatures, fill forms, organize pages and redact PDFs"),
  "pdf-organizer": pdf("Visual page grid for any document"),
  "pdf-presentation": pdf("Full-screen slides with keyboard navigation"),
  "pdf-protect": pdf("Encrypt a PDF with a password (AES-256)"),
  "pdf-redact": pdf("Black out text so it’s truly removed, search or draw, then flatten"),
  "pdf-restrict": pdf("Block copying, editing or printing without an open password"),
  "pdf-screenshot": pdf("Capture a region of a page as a crisp PNG"),
  "pdf-sign": pdf("Draw or type a signature and place it"),
  "pdf-studio": pdf("Organize, annotate, sign and watermark, all in one workspace"),
  "pdf-to-html": pdf("Convert the text layer into simple semantic HTML"),
  "pdf-to-images": pdf("Render pages to PNG or JPEG at any DPI"),
  "pdf-to-jpg": pdf("Render pages as JPEG images"),
  "pdf-to-png": pdf("Render pages as lossless PNG images"),
  "pdf-to-text": inspect("Extract the text layer from every page"),
  "pdf-to-webp": pdf("Render pages as WebP images (where the browser supports it)"),
  "pdf-unlock": pdf("Remove a PDF’s password or printing/copying restrictions"),
  "pdf-word-counter": inspect("Words, characters, reading time and per-page counts"),
  "pptx-to-pdf": pdf("Convert PowerPoint slides (PPTX) to a PDF, one slide per page"),
};
