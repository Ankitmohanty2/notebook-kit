import { getCategory, TOOLS } from "@/lib/registry";
import { toSearchable, type SearchableTool } from "./search";

/** Loaded lazily by the command palette so the registry stays out of the initial client bundle. */
export const SEARCH_INDEX: readonly SearchableTool[] = TOOLS.map((t) => toSearchable(t, getCategory(t.category).label));
