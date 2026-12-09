"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";

export function useCategoryLabel() {
  const t = useTranslations("Dashboard.categories");

  return useCallback(
    (categoryId: string | undefined, fallback: string) => {
      if (!categoryId) return fallback;
      return t.has(categoryId) ? t(categoryId) : fallback;
    },
    [t]
  );
}
