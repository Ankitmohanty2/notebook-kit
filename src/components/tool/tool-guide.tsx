import { Check } from "lucide-react";
import Link from "next/link";
import { SITE } from "@/config/site";
import type { CategoryDefinition } from "@/lib/registry/types";
import type { ToolDefinition } from "@/lib/registry/types";
import {
  toolFaqs,
  toolGuideLead,
  toolGuideSteps,
  toolKeywordTrail,
  toolPrivacyBullet,
  toolSeoTitle,
  toolTrustLine,
} from "@/lib/registry/tool-seo";

interface ToolGuideProps {
  tool: ToolDefinition;
  category: CategoryDefinition;
}

const TRUST = (tool: ToolDefinition) =>
  [
    "Free, with no sign-up or watermark",
    toolPrivacyBullet(tool),
    "Works in any modern browser",
  ] as const;

export function ToolGuide({ tool, category }: ToolGuideProps) {
  const title = toolSeoTitle(tool);
  const steps = toolGuideSteps(tool);
  const keywords = toolKeywordTrail(tool);
  const faqs = toolFaqs(tool);

  return (
    <section
      data-cat={tool.category}
      aria-labelledby="tool-guide-h"
      className="border-t-2 border-ink bg-surface-2"
    >
      <div className="mx-auto w-full max-w-[1180px] px-4 py-10 sm:px-6 lg:px-8">
        <p className="font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">{toolTrustLine(category)}</p>
        <h2 id="tool-guide-h" className="display mt-4 max-w-4xl text-[28px] leading-[1.1] tracking-[-0.03em] sm:text-[36px] lg:text-[42px]">
          {title}
        </h2>
        <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-ink-2">{toolGuideLead(tool)}</p>

        <ol className="mt-8 grid gap-3 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step} className="card flex gap-3 p-4 sm:flex-col sm:gap-3 sm:p-5">
              <span
                className="grid size-9 shrink-0 place-items-center rounded-[6px] border-2 border-ink bg-cat font-mono text-[15px] font-black text-[#111]"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <p className="text-[14px] leading-snug font-semibold text-ink">{step}</p>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-[13px] text-ink-3">
          <span className="font-bold text-ink-2">Also useful for:</span> {keywords}
        </p>

        <ul className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          {TRUST(tool).map((line) => (
            <li key={line} className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
              <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>

        <h3 className="mt-12 text-[18px] font-black tracking-[-0.02em] uppercase">Frequently asked questions</h3>
        <dl className="mt-4 grid gap-4">
          {faqs.map((item) => (
            <div key={item.question} className="card-flat border-2 border-ink p-4">
              <dt className="text-[14px] font-black">{item.question}</dt>
              <dd className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{item.answer}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-8 text-[13px] text-ink-3">
          Learn more in our{" "}
          <Link href="/privacy/" className="font-bold text-ink underline">
            privacy guide
          </Link>
          . {SITE.name} does not sell your data.
        </p>
      </div>
    </section>
  );
}
