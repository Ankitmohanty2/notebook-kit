import { CATEGORIES, featuredTools, toolsInCategory } from "./index";
import type { CategoryId } from "./types";

export interface NavCategory {
  id: CategoryId;
  label: string;
  count: number;
  featured: { slug: string; name: string }[];
}

/** Serializable navigation data for client components (sidebar, browse sheet). */
export function getNavCategories(): NavCategory[] {
  return CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    count: toolsInCategory(c.id).length,
    featured: featuredTools(c.id, 3).map((t) => ({ slug: t.slug, name: t.name })),
  }));
}
