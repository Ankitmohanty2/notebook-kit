import { Cpu, Lock, ShieldCheck, UserX, WifiOff } from "lucide-react";
import Link from "next/link";
import {
  BrowseCategories,
  CategorySection,
  MostUsed,
  pickTools,
  QuickActions,
} from "@/components/discovery/sections";
import { CompactToolCard } from "@/components/discovery/tool-card";
import { FavoritesPanel, RecentFilesPanel, RecentlyUsedChips } from "@/components/discovery/user-tools";
import { UniversalDrop } from "@/components/files/universal-drop";
import { KeyHints } from "@/components/layout/key-hints";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/primitives";
import { SITE } from "@/config/site";
import { CATEGORIES, implementedCount, TOTAL_CATEGORIES, TOTAL_TOOLS } from "@/lib/registry";
import { toCard } from "@/lib/registry/card";

const QUICK_ACTIONS = [
  "image-compress", "image-convert", "image-resize", "pdf-merge", "pdf-split", "pdf-compress",
  "json-formatter", "csv-to-json", "password-generator", "unit-converter", "zip-create", "word-counter",
  "qr-generator", "hash-generator",
];

const MOST_USED = [
  "image-compress", "image-convert", "pdf-merge", "pdf-split", "pdf-compress", "json-formatter",
  "regex-tester", "diff-checker", "qr-generator", "password-generator", "uuid-generator", "base64",
  "timestamp-converter", "word-counter", "case-converter", "color-tools", "image-resize", "csv-to-json",
];

const SECURITY_PICKS = [
  "password-generator", "passphrase-generator", "random-string", "secret-generator",
  "hash-generator", "jwt-inspect", "exif-remover", "file-hash",
];

export default function HomePage() {
  const working = implementedCount();
  return (
    <>
      <PageHeader>
        <span className="label hidden lg:inline">Dashboard</span>
        <KeyHints />
      </PageHeader>
      <PageScroll>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <p className="local-note text-[10.5px]">{SITE.name} · runs in your browser</p>
            <h1 className="display mt-4 text-[52px] sm:text-[68px] xl:text-[76px]">
              Everything you need.
              <span className="mt-2 block text-[30px] sm:text-[40px] xl:text-[44px]">
                Right in your{" "}
                <span data-cat="text" className="mark rotate-[-1.5deg]">
                  browser.
                </span>
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-ink-2">
              Images. PDFs. Data. Code. Files.{" "}
              <strong className="text-ink">All processed directly inside your browser</strong>, so your files never leave
              this device.
            </p>
            <div className="mt-5 flex flex-wrap gap-3" data-cat="text">
              <Button asChild variant="accent">
                <Link href="#browse-h">Browse all tools</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/privacy/">How privacy works</Link>
              </Button>
            </div>

            <div className="mt-7">
              <UniversalDrop />
            </div>

            <dl className="mt-5 grid grid-cols-2 border-2 border-ink sm:grid-cols-4">
              {[
                ["Tools", TOTAL_TOOLS],
                ["Working now", working],
                ["Categories", TOTAL_CATEGORIES],
                ["Uploads", 0],
              ].map(([label, value], i) => (
                <div key={label} className={`px-3 py-2 ${i > 0 ? "border-ink sm:border-s-2" : ""} ${i % 2 ? "border-s-2" : ""} ${i > 1 ? "border-t-2 sm:border-t-0" : ""}`}>
                  <dt className="label text-[10px]">{label}</dt>
                  <dd className="font-mono text-[28px] leading-tight font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <RecentlyUsedChips />
          </div>

          <aside className="flex flex-col gap-6" aria-label="Your tools and files">
            <section aria-labelledby="your-tools-h">
              <SectionHeading id="your-tools-h" className="[&_h2]:text-[20px]">
                Your tools
              </SectionHeading>
              <FavoritesPanel />
            </section>
            <section aria-labelledby="recent-files-h">
              <SectionHeading
                id="recent-files-h"
                className="[&_h2]:text-[20px]"
                action={
                  <Link href="/recent/" className="label text-[10px] hover:text-ink">
                    All →
                  </Link>
                }
              >
                Recent files
              </SectionHeading>
              <RecentFilesPanel />
            </section>
          </aside>
        </div>

        <QuickActions slugs={QUICK_ACTIONS} />
        <MostUsed slugs={MOST_USED} />
        <BrowseCategories total={TOTAL_TOOLS} />

        {CATEGORIES.map((c) => (
          <CategorySection key={c.id} category={c} />
        ))}

        <section
          aria-labelledby="privacy-h"
          className="card mt-20 grid overflow-hidden lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
        >
          <div className="card-ink p-6 sm:p-8">
            <p className="flex items-center gap-2">
              <span data-cat="security" className="rounded-[3px] border-2 border-paper bg-cat px-1 font-mono text-[10px] font-black text-[#111]">
                13
              </span>
              <span className="label text-paper/70">Privacy</span>
            </p>
            <h2 id="privacy-h" className="display mt-3 text-[40px] sm:text-[52px]">
              Your files are processed{" "}
              <span data-cat="security" className="mark border-paper text-[#111] shadow-none">
                locally.
              </span>
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                [Cpu, "No uploads", "Files are read by this tab and processed with browser APIs."],
                [UserX, "No account", "Nothing to sign in to. No tracking of your files."],
                [Lock, "No cloud AI", "No external processing services."],
                [WifiOff, "Works offline", "Once loaded, tools keep working without a connection."],
              ].map(([Icon, title, body]) => {
                const I = Icon as typeof Cpu;
                return (
                  <li key={title as string} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-[5px] border-2 border-paper">
                      <I className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-[13px] font-black uppercase">{title as string}</span>
                      <span className="text-[12.5px] opacity-80">{body as string}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <Button asChild variant="accent" className="mt-6" data-cat="security">
              <Link href="/privacy/">
                <ShieldCheck className="size-4" aria-hidden="true" />
                How it works
              </Link>
            </Button>
          </div>
          <div className="p-5">
            <p className="label mb-3">Privacy tools</p>
            <ul className="flex flex-col gap-2">
              {pickTools(SECURITY_PICKS, 6).map((t) => (
                <li key={t.slug} className="flex">
                  <CompactToolCard tool={toCard(t)} className="shadow-none" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </PageScroll>
    </>
  );
}
