import type { CardTool } from "@/components/discovery/tool-card";
import type { ToolDefinition } from "./types";

export function toCard(t: ToolDefinition): CardTool {
  return {
    slug: t.slug,
    name: t.name,
    description: t.description,
    category: t.category,
    icon: t.icon,
    accepts: t.accepts,
    implemented: t.status === "implemented",
  };
}
