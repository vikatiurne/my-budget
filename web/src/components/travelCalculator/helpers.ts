import { CATEGORIES } from "./categories";
import type { CategoryKey } from "./categories";

export const EMPTY_CATEGORY_TOTALS = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.key] = 0;
    return acc;
  },
  {} as Record<CategoryKey, number>
);

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
