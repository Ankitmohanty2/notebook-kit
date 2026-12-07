import Link from "next/link";
import { SITE } from "@/config/site";
import { CATEGORIES } from "@/lib/registry";

export function Footer() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-[1180px] px-4 pb-24 sm:px-6 lg:px-8 lg:pb-10">
      <div className="border-t-2 border-ink pt-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[22px] leading-none font-black tracking-[-0.04em] uppercase">Notebook Kit.</span>
            <span className="text-[13px] text-ink-2">{SITE.tagline} Nothing leaves your device.</span>
          </div>
          <nav aria-label="Categories">
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/${c.id}/`}
                    className="font-mono text-[11px] font-bold tracking-[0.06em] uppercase hover:underline"
                  >
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-4 text-[12.5px] text-ink-2">
          <Link href="/privacy/" className="underline underline-offset-2 hover:text-ink">
            Privacy
          </Link>
          {" · "}
          <Link href="/contact/" className="underline underline-offset-2 hover:text-ink">
            Contact
          </Link>
          {" · "}
          <Link href="/settings/" className="underline underline-offset-2 hover:text-ink">
            Settings
          </Link>
        </p>
      </div>
    </footer>
  );
}
