import type { OptionSpec } from "../types";

export interface ImageToolConfig {
  op: string;
  action: string;
  options?: readonly OptionSpec[];
  fixed?: Record<string, string | number | boolean>;
  auto?: boolean;
}