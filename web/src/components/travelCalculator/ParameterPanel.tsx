'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Share2, Trash2, Settings } from 'lucide-react';
import { Button } from '@/components/UI/button';
import { Input } from '@/components/UI/input';
import { CurrencyRatesPopover } from '@/components/calculator/CurrencyRatesPopover';
import type { RateCurrency } from '@/components/calculator/rates';
import { cn } from '@/lib/utils';
import { Counter } from './Counter';
import { CURRENCIES, CURRENCY_SYMBOLS, type Currency, type Rates } from './currency';
import { ParticipantsDialog } from '@/modules/trip-budget/ParticipantsDialog';
import type { Participant } from '@/modules/trip-budget/lib/participants';

interface ParameterPanelProps {
  tripTitle: string;
  onTripTitleChange: (value: string) => void;
  days: number;
  onDaysChange: (value: number) => void;
  travelers: number;
  onTravelersChange: (value: number) => void;
  displayCurrency: Currency;
  onDisplayCurrencyChange: (value: Currency) => void;
  rates: Rates;
  onRateChange: (currency: RateCurrency, value: number) => void;
  onRatesLoaded: (rates: Rates) => void;
  onClearAll: () => void;
  readOnly?: boolean;
  showClearAll?: boolean;
  onShare?: () => void;
  participants?: Participant[];
  onParticipantsSave?: (participants: Participant[]) => void;
}

export function ParameterPanel({
  tripTitle,
  onTripTitleChange,
  days,
  onDaysChange,
  travelers,
  onTravelersChange,
  displayCurrency,
  onDisplayCurrencyChange,
  rates,
  onRateChange,
  onRatesLoaded,
  onClearAll,
  readOnly = false,
  showClearAll = true,
  onShare,
  participants,
  onParticipantsSave,
}: ParameterPanelProps) {
  const t = useTranslations('TravelCalculator');
  const [participantsOpen, setParticipantsOpen] = useState(false);

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('eyebrow')}</p>
      <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{t('title')}</h1>
        {onShare && (
          <Button variant="outline" onClick={onShare} className="w-full sm:w-auto">
            <Share2 className="h-4 w-4" />
            {t('shareTrip')}
          </Button>
        )}
        {!readOnly && (
          <div className="gap-2 flex w-auto">
            <CurrencyRatesPopover
              rates={rates}
              onRateChange={onRateChange}
              onRatesLoaded={onRatesLoaded}
              label={t('ratesButton')}
            />
            {showClearAll && (
              <Button
                variant="ghost"
                onClick={onClearAll}
                className="w-full text-red-600 hover:bg-red-50 sm:w-auto bg-accent/10!"
              >
                <Trash2 className="h-4 w-4" />
                {t('clearAll')}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          {readOnly ? (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t('tripName')}
              </span>
              <p className="mt-2 text-lg font-semibold text-foreground">{tripTitle.trim() || t('untitledTrip')}</p>
            </div>
          ) : (
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t('tripName')}
              </span>
              <Input
                value={tripTitle}
                onChange={(event) => onTripTitleChange(event.target.value)}
                placeholder={t('tripNamePlaceholder')}
                className="mt-2"
              />
            </label>
          )}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('summaryCurrency')}
            </span>
            {readOnly ? (
              <p className="mt-2 text-lg font-semibold text-foreground">
                {displayCurrency} {CURRENCY_SYMBOLS[displayCurrency]}
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1 ">
                {CURRENCIES.map((currency) => (
                  <button
                    key={currency}
                    type="button"
                    onClick={() => onDisplayCurrencyChange(currency)}
                    className={cn(
                      'flex w-full items-center justify-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold transition',
                      displayCurrency === currency
                        ? 'bg-white text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {currency} {CURRENCY_SYMBOLS[currency]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:block md:space-y-4">
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('duration')}</span>
            {readOnly ? (
              <p className="mt-2 text-lg font-semibold text-foreground">
                {days} {t('daysLabel', { count: days })}
              </p>
            ) : (
              <div className="mt-2">
                <Counter value={days} onChange={onDaysChange} unit={t('daysLabel', { count: days })} />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
              {t('travelers')}{' '}
              {participants && participants.some((p) => !!p.name) ? (
                <span className="text-muted-foreground">({participants.map((p) => p.name).join(', ')})</span>
              ) : (
                ''
              )}
              {!readOnly && (
                <button
                  type="button"
                  aria-label={t('participantsSettings')}
                  onClick={() => setParticipantsOpen(true)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
              )}
            </span>
            {readOnly ? (
              <p className="mt-2 text-lg font-semibold text-foreground">
                {travelers} {t('travelersLabel', { count: travelers })}
              </p>
            ) : (
              <div className="mt-2">
                <Counter
                  value={travelers}
                  onChange={onTravelersChange}
                  unit={t('travelersLabel', { count: travelers })}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {participants && onParticipantsSave && (
        <ParticipantsDialog
          open={participantsOpen}
          onOpenChange={setParticipantsOpen}
          participants={participants}
          travelers={travelers}
          onSave={onParticipantsSave}
          mode="calculator"
        />
      )}
    </section>
  );
}
