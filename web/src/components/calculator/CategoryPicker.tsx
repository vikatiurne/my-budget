"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { getCategoryIcon, type Category } from "@/lib/categories";
import { useCategoryLabel } from "@/lib/useCategoryLabel";

interface CategoryPickerTriggerProps {
  category?: Category;
  open: boolean;
  onToggle: () => void;
}

export function CategoryPickerTrigger({
  category,
  open,
  onToggle,
}: CategoryPickerTriggerProps) {
  const t = useTranslations("Dashboard.picker");
  const categoryLabel = useCategoryLabel();
  const Icon = category ? getCategoryIcon(category.icon) : null;
  const label = category
    ? categoryLabel(category.id, category.label)
    : t("empty");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3 text-left text-sm text-foreground outline-none transition hover:bg-muted/40 focus:border-primary focus:ring-2 focus:ring-ring/20"
    >
      {category && Icon ? (
        <span className="flex min-w-0 items-center gap-2">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </span>
      ) : (
        <span className="text-muted-foreground">{label}</span>
      )}
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
          open ? "rotate-180" : ""
        }`}
      />
    </button>
  );
}

interface CategoryPickerProps {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  open: boolean;
  onClose: () => void;
}

export function CategoryPicker({
  categories,
  value,
  onChange,
  open,
  onClose,
}: CategoryPickerProps) {
  const t = useTranslations("Dashboard.picker");
  const categoryLabel = useCategoryLabel();
  const [query, setQuery] = useState("");

  const localizedCategories = useMemo(
    () =>
      categories.map((category) => ({
        ...category,
        label: categoryLabel(category.id, category.label),
      })),
    [categories, categoryLabel]
  );

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return localizedCategories;
    return localizedCategories.filter((category) =>
      category.label.toLowerCase().includes(normalized)
    );
  }, [localizedCategories, query]);

  return (
    <div
      aria-hidden={!open}
      className={`grid transition-all duration-200 ease-in-out ${
        open
          ? "grid-rows-[1fr] opacity-100"
          : "pointer-events-none grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        <div className="pt-4">
          <div className="rounded-2xl border border-border bg-white p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <p className="text-sm font-semibold text-foreground">
                {t("title")}
              </p>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative w-full md:w-48">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("search")}
                    tabIndex={open ? undefined : -1}
                    className="pl-9 text-sm"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  tabIndex={open ? undefined : -1}
                  className="gap-1 text-muted-foreground"
                >
                  {t("collapse")}
                  <ChevronUp className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {filtered.length === 0 ? (
                <p className="text-sm text-muted-foreground">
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
                      onClick={() => onChange(category.id)}
                      aria-pressed={active}
                      tabIndex={open ? undefined : -1}
                      className={`inline-flex basis-[calc(50%-0.25rem)] items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm transition md:basis-auto md:justify-start ${
                        active
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-white text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{category.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
