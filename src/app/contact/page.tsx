import { Bug, Lightbulb, Mail } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Report a bug, suggest a tool, or ask a question about ${SITE.name}.`,
  alternates: { canonical: "/contact/" },
};

const REASONS = [
  { icon: Bug, title: "Report a bug", subject: "Bug report", body: "Which tool, what you did, and what happened. Please don’t attach private files." },
  { icon: Lightbulb, title: "Suggest a tool", subject: "Tool suggestion", body: "Tell us what you’d like to do and with which file types." },
  { icon: Mail, title: "Anything else", subject: "Hello", body: "Questions about privacy, accessibility or anything else." },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader>
        <span className="label">Contact</span>
      </PageHeader>
      <PageScroll>
        <h1 className="display text-[44px] sm:text-[56px]">Contact</h1>
        <p className="mt-2 max-w-xl text-[14px] text-ink-2">
          {SITE.name} has no contact form or backend; these links open your email app with the subject filled in.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, subject, body }) => (
            <li key={title}>
              <a
                href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent(`${SITE.name}: ${subject}`)}`}
                className="card press flex h-full flex-col gap-3 p-5"
              >
                <Icon className="size-6" aria-hidden="true" />
                <span className="text-[17px] font-black tracking-[-0.02em] uppercase">{title}</span>
                <span className="text-[13px] text-ink-2">{body}</span>
                <span className="mt-auto font-mono text-[11px] font-bold">{SITE.contactEmail}</span>
              </a>
            </li>
          ))}
        </ul>
      </PageScroll>
    </>
  );
}
