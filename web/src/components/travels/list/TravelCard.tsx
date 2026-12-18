'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarDays, Check, Eye, MoreHorizontal, Scale, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/format';
import { Badge } from '@/components/UI/badge';
import { Button } from '@/components/UI/button';
import { Popover } from '@/components/UI/popover';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/UI/dialog';
import { CATEGORY_MAP } from '@/components/travelCalculator/categories';
import { formatMoney } from '@/components/travelCalculator/currency';
import type { ICalculationInfo, TravelStatus } from '@/types/types';
import {
  categoryShares,
  formatTripDate,
  perDayTotal,
  perPersonTotal,
  tripCurrency,
  wholeTotal,
} from './travelsListUtils';

interface TravelCardProps {
  trip: ICalculationInfo;
  locale: string;
  isCompared: boolean;
  isStatusPending: boolean;
  isDeletePending: boolean;
  onToggleCompare: (id: string) => void;
  onStatusChange: (id: string, status: TravelStatus) => void;
  onDelete: (id: string) => void;
}

export function TravelCard({
  trip,
  locale,
  isCompared,
  isStatusPending,
  isDeletePending,
  onToggleCompare,
  onStatusChange,
  onDelete,
}: TravelCardProps) {
  const t = useTranslations('Travels');
  const ts = useTranslations('Travels.status');
  const tc = useTranslations('TravelCalculator.categories');
  const router = useRouter();
  const menuRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const status = trip.status ?? 'dream';
  const statusMeta: Record<TravelStatus, { variant: 'muted' | 'warning' | 'success'; dot: string; label: string }> = {
    dream: {
      variant: 'muted',
      dot: 'bg-muted-foreground/60',
      label: ts('dream'),
    },
    planned: {
      variant: 'warning',
      dot: 'bg-[#d97a4a]',
      label: ts('planned'),
    },
    completed: {
      variant: 'success',
      dot: 'bg-[#1F4D3F]',
      label: ts('completed'),
    },
  };
  const meta = statusMeta[status];
  const isCompleted = status === 'completed';
  const categories = categoryShares(trip).slice(0, 3);
  const href = `/${locale}/travels/${trip._id}`;

  function goToDetail() {
    router.push(href);
  }

  function renderCategoryLine() {
    if (categories.length === 0) {
      return <span className="text-xs text-muted-foreground">{t('noExpenses')}</span>;
    }

    return (
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {categories.map((category, index) => {
          const def = CATEGORY_MAP[category.key];
          const Icon = def.icon;
          const percent = Math.round(category.share * 100);

          return (
            <span key={category.key} className="inline-flex items-center gap-1 whitespace-nowrap">
              {index > 0 && (
                <span className="hidden md:inline" aria-hidden="true">
                  ·
                </span>
              )}
              <Icon className="h-3.5 w-3.5 shrink-0 md:hidden" style={{ color: def.color }} />
              <span className="hidden md:inline">{tc(category.key)}</span>
              <span>{percent}%</span>
            </span>
          );
        })}
      </div>
    );
  }

  function renderCompareButton() {
    const label = isCompared ? t('compare.selected') : t('compare.add');

    return (
      <div className="shrink-0" onClick={(event) => event.stopPropagation()}>
        <Button
          variant={isCompared ? 'default' : 'outline'}
          size="icon"
          aria-label={label}
          title={label}
          className="h-8 w-8 rounded-lg"
          onClick={() => onToggleCompare(trip._id)}
        >
          <Scale className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={trip.title}
      onClick={goToDetail}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          goToDetail();
        }
      }}
      className="group flex h-full cursor-pointer flex-col rounded-2xl border border-border bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant={meta.variant} className="gap-1.5">
            <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
            {meta.label}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatTripDate(trip, locale, false)}
          </span>
          {trip.pending_amount ? (
            <Badge variant="warning">
              {t('pendingBadge', {
                amount: formatCurrency(trip.pending_amount),
              })}
            </Badge>
          ) : null}
        </div>

        <div className="relative shrink-0" onClick={(event) => event.stopPropagation()}>
          <button
            ref={menuRef}
            type="button"
            aria-label={t('menu')}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <Popover
            open={menuOpen}
            onOpenChange={setMenuOpen}
            anchorRef={menuRef}
            width={220}
            minWidth={180}
            estimatedHeight={120}
            align="end"
            padding="p-1"
            surfaceClassName="bg-gray-100"
            className="min-w-[180px] max-w-[220px]"
          >
            <div role="menu" className="flex flex-col gap-0.5">
              {!isCompleted && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={isStatusPending}
                  onClick={() => {
                    setMenuOpen(false);
                    onStatusChange(trip._id, 'completed');
                  }}
                  className="flex h-8 w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 text-left text-sm text-foreground transition hover:bg-muted disabled:opacity-50"
                >
                  <Check className="size-4 text-[#1F4D3F]" />
                  {t('markCompleted')}
                </button>
              )}
              {status === 'planned' && (
                <Link
                  href={`/${locale}/trips/${trip._id}/settlements`}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-8 w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 text-left text-sm text-foreground transition hover:bg-muted"
                >
                  <Scale className="size-4 text-[#1F4D3F]" />
                  {t('mutualSettlements')}
                </Link>
              )}
              <Link
                href={href}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex h-8 w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm text-foreground transition hover:bg-muted"
              >
                <Eye className="size-4" />

                {t('details')}
              </Link>
              <button
                type="button"
                role="menuitem"
                disabled={isDeletePending}
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
                className="flex h-8 w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 text-left text-sm text-red-600 transition hover:bg-muted disabled:opacity-50"
              >
                <Trash2 className="size-4" />
                {t('delete')}
              </button>
            </div>
          </Popover>
        </div>
      </div>

      <h2 className="mt-3 truncate text-xl font-bold text-foreground">{trip.title}</h2>

      <div className="mt-4 grid grid-cols-3 divide-x divide-border">
        <Metric label={t('metrics.total')} value={formatMoney(wholeTotal(trip), tripCurrency(trip))} />
        <Metric
          label={t('metrics.perPerson')}
          value={formatMoney(perPersonTotal(trip), tripCurrency(trip))}
          className="px-3"
        />
        <Metric
          label={t('metrics.perDay')}
          value={formatMoney(perDayTotal(trip), tripCurrency(trip))}
          className="pl-3"
        />
      </div>

      <div className="mt-auto">
        <div className="mt-4 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            {renderCategoryLine()}
            {renderCompareButton()}
          </div>
        </div>
      </div>

      <div onClick={(event) => event.stopPropagation()}>
        {confirmOpen &&
          createPortal(
            <Dialog open onOpenChange={setConfirmOpen}>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle className="text-xl">{t('confirmDeleteTitle')}</DialogTitle>
                  <DialogDescription>{t('confirmDeleteDescription', { title: trip.title })}</DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
                    {t('cancel')}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={isDeletePending}
                    onClick={() => {
                      setConfirmOpen(false);
                      onDelete(trip._id);
                    }}
                  >
                    {t('delete')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>,
            document.body,
          )}
      </div>
    </article>
  );
}

function Metric({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn('min-w-0 pr-3', className)}>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-base font-bold tracking-tight text-foreground sm:text-lg">{value}</p>
    </div>
  );
}
