"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/UI/sheet";
import { Input } from "@/components/UI/input";
import { getCategoryIcon, type Category } from "@/lib/categories";
import { useCategoryLabel } from "@/lib/useCategoryLabel";

interface CategoryBottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}

export function CategoryBottomSheet({
  open,
  onOpenChange,
  categories,
  value,
  onChange,
}: CategoryBottomSheetProps) {
  const t = useTranslations("Dashboard.picker");
  const categoryLabel = useCategoryLabel();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const localizedCategories = useMemo(
    () =>
      categories.map((category) => ({
        ...category,
        label: categoryLabel(category.id, category.label),
      })),
    [categories, categoryLabel]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return localizedCategories;
    return localizedCategories.filter((category) =>
      category.label.toLowerCase().includes(normalized)
    );
  }, [localizedCategories, query]);

  function selectCategory(id: string) {
    onChange(id);
    onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        closeLabel={t("close")}
        overlayLabel={t("close")}
        className="max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-3xl pb-[calc(1.25rem_+_env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle className="text-lg font-semibold">
            {t("mobileTitle")}
          </SheetTitle>
        </SheetHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("mobileSearch")}
            className="pl-9"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {filtered.length === 0 ? (
            <p className="col-span-3 py-6 text-center text-sm text-muted-foreground">
              {t("notFound")}
            </p>
          ) : (
            filtered.map((category) => {
              const Icon = getCategoryIcon(category.icon);
              const active = category.id === value;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectCategory(category.id)}
                  aria-pressed={active}
                  className={`flex min-w-0 items-center justify-center gap-1.5 rounded-full border px-2.5 py-2 text-xs font-medium transition ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-white text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{category.label}</span>
                </button>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
