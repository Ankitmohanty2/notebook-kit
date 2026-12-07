import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { SITE } from "@/config/site";
import { TOTAL_TOOLS } from "@/lib/registry";

export const metadata: Metadata = {
  title: "Privacy",
  description: `How ${SITE.name} handles your files: local processing in your browser, what is stored on your device, and what never leaves your machine.`,
  alternates: { canonical: "/privacy/" },
};

const SECTIONS: { title: string; body: ReactNode }[] = [
  {
    title: "The short version",
    body: (
      <>
        <p>
          {SITE.name} is built so you can convert, edit and inspect files without handing them to a server. When you use a
          tool marked <strong>LOCAL</strong>, the bytes you choose stay on your device: they are read in this browser tab,
          processed with JavaScript and browser APIs, and shown back to you as a download or preview. We do not run a
          “upload queue” behind the tools and we do not operate a user database that stores your documents.
        </p>
        <ul>
          <li>No account and no sign-in.</li>
          <li>No cloud processing of your file contents.</li>
          <li>No advertising or third-party analytics trackers in the app code.</li>
          <li>Optional on-device history (favorites, recent tools) that you can wipe in Settings.</li>
        </ul>
        <p>
          If that ever changes for a specific tool, the UI will say so before you run it. Today, every implemented tool in
          the catalogue is designed to run locally in your browser.
        </p>
      </>
    ),
  },
  {
    title: "Your files stay on this device",
    body: (
      <>
        <p>
          When you drop, pick or paste a file, the browser loads it into memory for this tab only. Heavy work (large PDFs,
          images, audio) often runs in a <strong>Web Worker</strong> so the page stays responsive, but workers are still
          part of your browser process on your machine—they do not send your file to our servers or to a remote GPU farm.
        </p>
        <p>
          Output is delivered as a blob URL or a download triggered in the browser. Until you save or copy it somewhere
          else, the result lives the same way the input did: in RAM on your device. Closing the tab releases that memory;
          we do not retain file contents after you leave.
        </p>
        <p>
          The universal drop zone and individual tools may suggest formats and compatible tools based on file signatures, but
          that detection also happens locally by reading the first bytes of the file in your browser.
        </p>
      </>
    ),
  },
  {
    title: "LOCAL and NETWORK labels",
    body: (
      <>
        <p>
          Each tool page shows a privacy badge in the header and a line in the status bar (usually “Runs in this browser ·
          nothing uploaded”). These mean the same thing:
        </p>
        <dl className="mt-3 grid gap-3">
          <div className="card-flat border-2 border-ink px-3 py-2">
            <dt className="font-black uppercase">LOCAL</dt>
            <dd className="mt-1 text-ink-2">
              Processing is intended to happen entirely in your browser. Network access is not required after the app and
              tool code have loaded. Your file content is not sent to us for processing.
            </dd>
          </div>
          <div className="card-flat border-2 border-ink px-3 py-2">
            <dt className="font-black uppercase">NETWORK</dt>
            <dd className="mt-1 text-ink-2">
              Reserved for tools that must call an external service (for example a live API lookup). If such a tool is
              added, it will be labelled NETWORK, its manifest will document what is sent, and registry tests enforce that
              privacy mode. There is no hidden network path for LOCAL tools.
            </dd>
          </div>
        </dl>
        <p className="mt-3">
          Some tools use libraries like <code className="font-mono text-[12px]">pdf-lib</code>,{" "}
          <code className="font-mono text-[12px]">pdf.js</code>, or Web Crypto—they are bundled with the site and execute
          locally like the rest of the code.
        </p>
      </>
    ),
  },
  {
    title: "What we store in your browser",
    body: (
      <>
        <p>
          To make the app feel personal, a small amount of <strong>metadata</strong> can be saved on your device using{" "}
          <strong>IndexedDB</strong> (and a few preferences in <strong>localStorage</strong>). Nothing in this list includes
          the contents of files you process:
        </p>
        <ul>
          <li>
            <strong>Favorites</strong> — tool slugs you star for quick access.
          </li>
          <li>
            <strong>Recent tools</strong> — which tools you opened and when (slug + timestamp).
          </li>
          <li>
            <strong>Recent searches</strong> — terms you typed in the command palette (not what was inside your files).
          </li>
          <li>
            <strong>Recent files</strong> — file <em>name</em>, <em>size</em> and <em>detected type</em> only, so we can
            suggest tools again. The file itself is not stored.
          </li>
          <li>
            <strong>Appearance and layout</strong> — light / dark / system theme and whether the sidebar is collapsed.
          </li>
        </ul>
        <p>
          If IndexedDB is blocked (some private modes or enterprise policies), favorites and history still work for the
          current session in memory, but they may not survive a full tab close.
        </p>
        <p>
          Open <Link href="/settings/">Settings</Link> to see counts, an estimate of how much browser storage this site
          uses (quota from the browser’s Storage API), and a control to <strong>clear all local data</strong>. You can also
          remove site data from your browser’s privacy or site-settings panel, which clears the same stores.
        </p>
      </>
    ),
  },
  {
    title: "What we do not collect",
    body: (
      <>
        <p>For the purposes of running {SITE.name} as shipped, we do not operate infrastructure that receives:</p>
        <ul>
          <li>The contents of documents, images, PDFs, audio or video you process.</li>
          <li>Outputs you generate (passwords, keys, converted files, etc.) unless you choose to copy or download them elsewhere.</li>
          <li>A profile tied to your identity—there is no account system.</li>
          <li>Cross-site advertising identifiers from embedded trackers in the application bundle (we do not ship analytics SDKs in the app source).</li>
        </ul>
        <p>
          Your hosting provider or CDN (where you download the HTML, JavaScript and fonts from) will see ordinary web
          requests when you load pages, like any website. That is separate from file processing and is covered below under
          network requests.
        </p>
      </>
    ),
  },
  {
    title: "No accounts, no file tracking",
    body: (
      <>
        <p>
          You do not create a user account to use {SITE.name}. There is no central login, no synced cloud library of your
          documents, and no server-side history of which files you touched. Recent lists exist only where your browser
          stores them, under your control.
        </p>
        <p>
          That design choice is deliberate: many tools handle sensitive material—contracts, medical forms, keys, personal
          photos. Keeping processing client-side avoids turning the product into a data processor for your files.
        </p>
      </>
    ),
  },
  {
    title: "Clipboard, downloads and sharing",
    body: (
      <>
        <p>
          Tools may offer <strong>Copy</strong> or <strong>Download</strong>. Those actions use the browser’s clipboard and
          download APIs on your device. We do not receive a copy when you click them.
        </p>
        <p>
          If you paste a JWT, text or file into a tool, it is handled like any other input: in-memory in the tab. Pasting
          from the clipboard is subject to your OS and browser permissions; we do not request clipboard access except when
          you explicitly use a copy button we provide.
        </p>
        <p>
          Anything you share manually—emailing an export, uploading to another site—is outside {SITE.name} and governed by
          that service’s policies.
        </p>
      </>
    ),
  },
  {
    title: "Passwords, keys and security tools",
    body: (
      <>
        <p>
          Generators (passwords, passphrases, UUIDs, secrets) and security utilities (encryption, hashing, TOTP, key pairs)
          compute values in your browser. Entropy and algorithms are documented per tool where relevant.
        </p>
        <p>
          For encryption tools, keys derived from passwords stay in memory for the operation; we do not transmit them.
          Encrypted blobs you download are only as safe as where you store them and the strength of your password.
        </p>
        <p>
          <strong>Decoding is not trusting.</strong> JWT and similar tools may decode payloads for inspection; signature
          verification with a secret you enter still happens locally with Web Crypto—they do not replace server-side
          validation before you act on a token in production systems.
        </p>
      </>
    ),
  },
  {
    title: "Files are treated as untrusted",
    body: (
      <>
        <p>
          Any file you open might be malformed or malicious. {SITE.name} treats uploads as <strong>untrusted data</strong>:
        </p>
        <ul>
          <li>
            Types are inferred from <strong>magic bytes</strong>, not just the file extension, and mismatches are surfaced
            when detection is uncertain.
          </li>
          <li>We do not execute uploaded binaries as programs on a server—there is no server execution path for your uploads.</li>
          <li>
            Extremely large files may be rejected or slow the tab; a single-file size cap applies to the universal drop (
            {Math.round(SITE.maxFileBytes / (1024 * 1024 * 1024))} GB upper bound in configuration) to protect browser
            stability.
          </li>
        </ul>
        <p>
          You should still only open files from sources you trust; a hostile PDF or image can attempt browser-level exploits
          like any other site that displays files. Keeping your browser updated is important.
        </p>
      </>
    ),
  },
  {
    title: "HTML, Markdown and previews",
    body: (
      <>
        <p>
          When a tool shows an HTML or Markdown preview, content is passed through a sanitizer (DOMPurify) before it is
          inserted into the page. That reduces the risk of script injection from pasted markup. Previews are for convenience;
          do not treat them as a guarantee against every possible payload.
        </p>
        <p>Plain text and JSON views do not execute embedded scripts; they are rendered as text.</p>
      </>
    ),
  },
  {
    title: "Network requests",
    body: (
      <>
        <p>Loading {SITE.name} downloads:</p>
        <ul>
          <li>HTML pages and layout.</li>
          <li>JavaScript bundles (including tool code loaded on demand when you open a tool).</li>
          <li>Fonts (Inter via the Next.js font pipeline) and icons.</li>
        </ul>
        <p>
          Those requests go to whatever host serves the site ({new URL(SITE.url).host} in production). They are standard
          static assets, not your uploaded files. After the first visit, many assets can be cached by the browser or a
          service worker if one is enabled in the future.
        </p>
        <p>
          Tool modules are split so visiting one tool does not download all {TOTAL_TOOLS} implementations at once; each
          family loads when needed, still from the same origin as the app.
        </p>
        <p>
          Using a tool marked LOCAL does not add a separate “upload” request for your file. If your network is offline after
          the app is cached, many tools continue to work until you reload and need a fresh bundle.
        </p>
      </>
    ),
  },
  {
    title: "Offline use",
    body: (
      <>
        <p>
          Once pages and tool scripts are cached by your browser, you can use many tools without an active connection. Data
          you process remains local either way. Offline behaviour depends on what the browser has cached; a hard refresh or
          cleared cache may require network access again to fetch code.
        </p>
        <p>
          Favorites and history still read from IndexedDB offline when persistence is available.
        </p>
      </>
    ),
  },
  {
    title: "Shared or public computers",
    body: (
      <>
        <p>
          On a shared machine, anyone with access to the browser profile can see favorites, recent tools and theme
          preferences stored for this site. They cannot recover file contents you processed unless you left downloads on
          disk or copies in the clipboard.
        </p>
        <p>
          Use <Link href="/settings/">Settings → Clear all local data</Link> when you finish on a shared computer, or use
          a private browsing window if you do not want IndexedDB history to persist.
        </p>
      </>
    ),
  },
  {
    title: "Browser extensions and devtools",
    body: (
      <>
        <p>
          Extensions with permission to read page content, modify JavaScript or intercept network traffic can see what you
          do in any website, including {SITE.name}. We cannot control extensions you install. Developer tools open in your
          browser can inspect memory and network while you debug; that is local to your machine.
        </p>
      </>
    ),
  },
  {
    title: "Children",
    body: (
      <p>
        {SITE.name} is a general-purpose utility site, not directed at children under 13. We do not knowingly collect
        personal information from children because we do not operate a sign-up flow or server-side profiles. If you are a
        parent or guardian and believe a child has saved data in the browser on a shared device, clear site data in the
        browser or use Settings to remove local history.
      </p>
    ),
  },
  {
    title: "Honest limits",
    body: (
      <>
        <p>
          “Local” describes our architecture and intent, not a formal certification. Browsers differ; bugs happen. Some
          tools depend on features your browser may lack (for example certain image codecs, WebCodecs for video, or{" "}
          <code className="font-mono text-[12px]">BarcodeDetector</code> for QR scanning). Tools document constraints in
          the UI when results are partial.
        </p>
        <p>
          PDF password protection and some Office conversions cannot be fully implemented in the browser with our current
          libraries; those tools explain the limitation instead of silently doing the wrong thing.
        </p>
      </>
    ),
  },
  {
    title: "Changes to this page",
    body: (
      <p>
        If we change how data is handled—for example adding an optional NETWORK tool or persistence—we will update this
        page and the in-app labels so you can see what changed before you rely on a tool. Material changes to local-only
        processing would be called out prominently.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader>
        <span className="label">Privacy</span>
      </PageHeader>
      <PageScroll>
        <p className="local-note text-[10.5px]">Plain-language privacy · last updated December 2026</p>
        <h1 className="display mt-4 text-[44px] sm:text-[64px]">
          Your files are processed{" "}
          <span data-cat="security" className="mark">
            locally.
          </span>
        </h1>
        <p className="prose-md mt-6 max-w-3xl text-[15px] text-ink-2">
          {SITE.name} is a {TOTAL_TOOLS}-tool browser workshop. This page explains what happens to your data when you use
          it: what stays on your device, what never gets uploaded, and what small preferences we may store so the app
          remembers your favorites. It is written to be readable, not to replace legal advice for your jurisdiction.
        </p>
        <div className="mt-10 grid max-w-3xl gap-5">
          {SECTIONS.map((s, i) => (
            <section key={s.title} className="card p-5 sm:p-6">
              <h2 className="flex items-baseline gap-3 text-[18px] font-black tracking-[-0.02em] uppercase">
                <span className="font-mono text-[12px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h2>
              <div className="prose-md mt-3 flex flex-col gap-3 text-[14px] [&_ul]:list-disc [&_ul]:ps-5 [&_ul]:text-ink-2 [&_li]:mt-1">
                {s.body}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-8 max-w-3xl text-[13px] text-ink-2">
          Questions or concerns about privacy?{" "}
          <Link href="/contact/" className="font-bold underline">
            Get in touch
          </Link>
          . For a quick view of storage use and saved history, open{" "}
          <Link href="/settings/" className="font-bold underline">
            Settings
          </Link>
          .
        </p>
      </PageScroll>
    </>
  );
}