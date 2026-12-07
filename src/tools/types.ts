import type { ComponentType } from "react";

/** Thrown by tool logic for problems with the user's input; the message is shown as-is. */
export class ToolError extends Error {
  constructor(
    message: string,
    /** Optional 1-based line/column for editor highlighting. */
    readonly position?: { line: number; column: number },
  ) {
    super(message);
    this.name = "ToolError";
  }
}

export type OptionValue = string | number | boolean;
export type OptionValues = Record<string, OptionValue>;

interface BaseOption<K extends string> {
  key: K;
  label: string;
  hint?: string;
  /** Group heading in the settings rail. */
  group?: string;
}

export type OptionSpec<K extends string = string> =
  | (BaseOption<K> & { type: "select"; choices: readonly { value: string; label: string }[]; default: string; segmented?: boolean })
  | (BaseOption<K> & { type: "toggle"; default: boolean })
  | (BaseOption<K> & { type: "number"; default: number; min?: number; max?: number; step?: number; unit?: string })
  | (BaseOption<K> & { type: "slider"; default: number; min: number; max: number; step?: number; unit?: string })
  | (BaseOption<K> & { type: "text"; default: string; placeholder?: string; maxLength?: number })
  | (BaseOption<K> & { type: "color"; default: string });

/** Values for a list of option specs, keyed by option key. */
export function defaultOptions(specs: readonly OptionSpec[]): OptionValues {
  return Object.fromEntries(specs.map((s) => [s.key, s.default]));
}

export interface ToolProps {
  slug: string;
}

export type ToolComponent = ComponentType<ToolProps>;
