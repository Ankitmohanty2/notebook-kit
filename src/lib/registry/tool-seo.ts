import { SITE } from "@/config/site";
import type { CategoryDefinition, ToolDefinition } from "./types";

/** Jellykit-style H2 for the guide block under each tool. */
export function toolSeoTitle(tool: ToolDefinition): string {
  const base = tool.description.trim().replace(/\.$/, "");
  const phrase = base ? base.charAt(0).toLowerCase() + base.slice(1) : `use ${tool.name.toLowerCase()}`;
  return `How to ${phrase} for free, with no upload`;
}

export function toolGuideLead(tool: ToolDefinition): string {
  const desc = tool.description.trim().endsWith(".") ? tool.description.trim() : `${tool.description.trim()}.`;
  return `${desc} ${SITE.name}'s ${tool.name} is free and works in your browser: nothing you enter is sent to a server.`;
}

export function toolTrustLine(category: CategoryDefinition): string {
  return `${category.title} · Free · No upload · No sign-up`;
}

function defaultSteps(tool: ToolDefinition): [string, string, string] {
  const hasFile = tool.accepts.some((k) => ["image", "pdf", "audio", "video", "zip", "any"].includes(k));
  const gen = !tool.accepts.length && tool.outputs.includes("text");
  if (gen) {
    return [
      `Open ${tool.name} and choose your options in the settings panel.`,
      "New values appear instantly as you adjust sliders and toggles.",
      "Copy a result or download them as a text file.",
    ];
  }
  if (hasFile) {
    return [
      `Open ${tool.name} and drop or choose your file.`,
      "Adjust options in the settings panel if the tool offers them.",
      "Press the action button, preview the result, then download.",
    ];
  }
  return [
    `Open ${tool.name} and paste or type in the input pane (or open a file).`,
    "Change options on the right; the output updates as you work.",
    "Copy the result or download it where available.",
  ];
}

/** Exactly three short steps for the guide cards. */
export function toolGuideSteps(tool: ToolDefinition): [string, string, string] {
  const fromMeta = tool.steps.filter(Boolean);
  if (fromMeta.length >= 3) return [fromMeta[0], fromMeta[1], fromMeta[2]];
  if (fromMeta.length === 2) {
    const d = defaultSteps(tool);
    return [fromMeta[0], fromMeta[1], d[2]];
  }
  if (fromMeta.length === 1) {
    const d = defaultSteps(tool);
    return [fromMeta[0], d[1], d[2]];
  }
  return defaultSteps(tool);
}

export function toolKeywordTrail(tool: ToolDefinition, max = 10): string {
  const words = tool.keywords
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 1 && k !== tool.slug.replace(/-/g, " "));
  const unique = [...new Set(words)].slice(0, max);
  return unique.length ? unique.join(" · ") : tool.slug.replace(/-/g, " · ");
}

export function toolPrivacyBullet(tool: ToolDefinition): string {
  const uploadsFiles = tool.accepts.some((k) => ["image", "pdf", "audio", "video", "zip", "any"].includes(k));
  return uploadsFiles ? "Files never leave your device" : "Nothing you enter is uploaded";
}

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export function toolFaqs(tool: ToolDefinition): ToolFaqItem[] {
  const local = tool.privacy === "local";
  return [
    {
      question: `Is ${tool.name} free?`,
      answer: `Yes. ${tool.name} on ${SITE.name} is free to use with no sign-up, subscription or watermark.`,
    },
    {
      question: local ? `Do my files or text get uploaded?` : `Does this tool use the network?`,
      answer: local
        ? `No. ${tool.name} runs in your browser tab. Your input is processed locally and is not sent to ${SITE.name} servers.`
        : `${tool.name} may send requests to addresses you provide. Read the tool description before running it.`,
    },
    {
      question: `Do I need to install anything?`,
      answer: `No app install is required. Use any modern browser (Chrome, Edge, Firefox or Safari). After the page loads, many tools also work offline.`,
    },
  ];
}