'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Search, X } from 'lucide-react';
import { CardTitle } from '@/components/UI/card';
import { Input } from '@/components/UI/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/UI/tabs';
import { CategorySelect, type CategoryOption } from './CategorySelect';
import type { OperationTab } from './types';
import { Button } from '@/components/UI/button';

interface OperationsHeaderProps {
  monthLabel: string;
  filteredCount: number;
  tab: OperationTab;
  onTabChange: (tab: OperationTab) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
  categoryOptions: CategoryOption[];
}

export function OperationsHeader({
  monthLabel,
  filteredCount,
  tab,
  onTabChange,
  query,
  onQueryChange,
  selectedCategory,
  onCategoryChange,
  categoryOptions,
}: OperationsHeaderProps) {
  const t = useTranslations('Dashboard.operations');
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        onQueryChange('');
      }
      return next;
    });
  };

  useEffect(() => {
    if (searchOpen) {
      const timer = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(timer);
    }
  }, [searchOpen]);

  const categorySelect = (
    <CategorySelect
      value={selectedCategory ?? 'all'}
      onChange={(value) => onCategoryChange(value === 'all' ? null : value)}
      options={categoryOptions}
      placeholder={t('allCategories')}
      ariaLabel={t('filterAria')}
    />
  );

  const searchButton = (
    <Button
      variant="ghost"
      onClick={toggleSearch}
      aria-expanded={searchOpen}
      aria-label={t('searchPlaceholder')}
    >
      {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
    </Button>
  );

  const tabsBlock = (
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)}>
      <TabsList className="rounded-full bg-muted/60 p-1">
        <TabsTrigger value="all">{t('tabAll')}</TabsTrigger>
        <TabsTrigger value="expense">{t('tabExpense')}</TabsTrigger>
        <TabsTrigger value="income">{t('tabIncome')}</TabsTrigger>
      </TabsList>
    </Tabs>
  );

  const searchRow = (
    <div
      className={`grid transition-[grid-template-rows,opacity,margin-top] duration-300 ease-out ${
        searchOpen
          ? 'mt-3 grid-rows-[1fr] opacity-100'
          : 'mt-0 grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* Desktop (lg+) */}
      <div className="hidden lg:flex lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="min-w-0">
          <CardTitle className="text-2xl font-bold">{t('title', { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t('records', { count: filteredCount })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {tabsBlock}
          <div className="min-w-[180px]">{categorySelect}</div>
          {searchButton}
        </div>
      </div>

      {/* Tablet (md) */}
      <div className="hidden flex-col gap-4 md:flex lg:hidden">
        <div>
          <CardTitle className="text-2xl font-bold">{t('title', { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t('records', { count: filteredCount })}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tabsBlock}
          <div className="flex items-center gap-3">
            <div className="min-w-[180px]">{categorySelect}</div>
            {searchButton}
          </div>
        </div>
      </div>

      {/* Mobile (<md) */}
      <div className="flex flex-col gap-3 md:hidden">
        <div>
          <CardTitle className="text-2xl font-bold">{t('title', { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t('records', { count: filteredCount })}</p>
        </div>
        <div className="-mx-1 overflow-x-auto px-1">
          <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)} className="w-full">
            <TabsList className="inline-flex w-full rounded-full bg-muted/60 p-1">
              <TabsTrigger value="all">{t('tabAll')}</TabsTrigger>
              <TabsTrigger value="expense">{t('tabExpense')}</TabsTrigger>
              <TabsTrigger value="income">{t('tabIncome')}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">{categorySelect}</div>
          {searchButton}
        </div>
      </div>

      {searchRow}
    </div>
  );
}