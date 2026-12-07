import type { Plugin } from "prettier";
import { ToolError } from "../types";

export type PrettierParser = "html" | "css" | "scss" | "less" | "markdown" | "babel" | "typescript" | "yaml";

const PLUGINS = {
  html: () => import("prettier/plugins/html"),
  postcss: () => import("prettier/plugins/postcss"),
  babel: () => import("prettier/plugins/babel"),
  estree: () => import("prettier/plugins/estree"),
  markdown: () => import("prettier/plugins/markdown"),
  typescript: () => import("prettier/plugins/typescript"),
  yaml: () => import("prettier/plugins/yaml"),
} as const;

const NEEDS: Record<PrettierParser, (keyof typeof PLUGINS)[]> = {
  html: ["html", "postcss", "babel", "estree"],
  css: ["postcss"],
  scss: ["postcss"],
  less: ["postcss"],
  markdown: ["markdown", "babel", "estree", "postcss"],
  babel: ["babel", "estree"],
  typescript: ["typescript", "estree"],
  yaml: ["yaml"],
};

/** Formats code with Prettier; the formatter and the plugins it needs download only on first use. */
export async function prettierFormat(
  code: string,
  parser: PrettierParser,
  opts: { tabWidth: number; useTabs?: boolean; printWidth?: number },
): Promise<string> {
  const [prettier, ...plugins] = await Promise.all([import("prettier/standalone"), ...NEEDS[parser].map((p) => PLUGINS[p]())]);
  try {
    return await prettier.format(code, {
      parser,
      plugins: plugins as Plugin[],
      tabWidth: opts.tabWidth,
      useTabs: opts.useTabs ?? false,
      printWidth: opts.printWidth ?? 100,
    });
  } catch (e) {
    const err = e as { loc?: { start?: { line: number; column: number } }; message: string };
    const first = err.message.split("\n")[0].replace(/\s*\(\d+:\d+\)$/, "");
    const start = err.loc?.start;
    throw new ToolError(start ? `Line ${start.line}, column ${start.column}: ${first}` : first);
  }
}
