'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle, RefreshCw, Settings, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/UI/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/UI/card';
import { Badge } from '@/components/UI/badge';
import Container from '@/components/containers/Container';
import { useTripBudget, useSettlements } from '@/modules/trip-budget/hooks/useTripBudget';
import { ParticipantsDialog } from '@/modules/trip-budget/ParticipantsDialog';
import { putParticipants } from '@/utils/api';
import type { Participant, Settlement } from '@/types/types';
import { cn } from '@/lib/utils';

interface SettlementsPageProps {
  tripId: string;
}

export function SettlementsPage({ tripId }: SettlementsPageProps) {
  const t = useTranslations('Settlements');
  const p = useTranslations('Participants');
  const locale = useLocale();
  const router = useRouter();

  const { data: trip, isPending, isError, refetch } = useTripBudget(tripId);
  const {
    data: settlements = [],
    isPending: isSettlementsPending,
    paySettlement: paySettlementMutation,
    isPaying: isPayingSettlement,
  } = useSettlements(tripId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>(trip?.participants ?? []);

  // Non-planned trips are not eligible for settlements — redirect to travel detail.
  useEffect(() => {
    if (trip?.status && trip.status !== 'planned') {
      router.push(`/${locale}/travels/${tripId}`);
    }
  }, [trip?.status, tripId, locale, router]);

  // Keep local participants in sync with the trip data.
  useEffect(() => {
    if (trip) {
      setParticipants(trip.participants ?? []);
    }
  }, [trip]);

  const currency = trip?.currency ?? 'UAH';

  const tripParticipants = trip?.participants ?? [];
  const hasParticipants = tripParticipants.length > 0;

  function formatAmount(amount: number): string {
    return new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  const handlePay = async (settlementId: string) => {
    try {
      await paySettlementMutation(settlementId);
    } catch {
      // Error surface handled by toast/inline if needed
    }
  };

  const handleSave = async (ps: Participant[]) => {
    try {
      await putParticipants(tripId, ps);
      setParticipants(ps);
      await refetch();
      setDialogOpen(false);
    } catch {
      // Error surface handled by putParticipants error boundary / toast if needed
    }
  };

  const handleRemove = (participantId: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
  };

  if (isPending || isSettlementsPending) {
    return <LoadingState />;
  }

  if (isError || !trip) {
    return <ErrorState onRetry={refetch} />;
  }

  return (
    <Container>
      <div >
        <Link
          href={`/${locale}/travels`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('back')}
        </Link>

        <div className="flex items-center gap-2 mt-1 sm:mt-2">
          <h1 className="text-3xl font-bold text-foreground">
            {t('header')}
          </h1>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDialogOpen(true)}
            aria-label={p('title')}
            className="hidden sm:inline-flex mt-1"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mb-6">
        <p className="mt-1 text-sm text-muted-foreground">
          {t('subtitle', { trip: trip.title, currency })}
        </p>
      </div>

      {!hasParticipants ? (
        <EmptyState onSetupParticipants={() => setDialogOpen(true)} />
      ) : settlements.length === 0 ? (
        <AllSettledState />
      ) : (
        <SettlementsList
          settlements={settlements}
          currency={currency}
          formatAmount={formatAmount}
          onPay={handlePay}
          isPaying={isPayingSettlement}
        />
      )}

      <ParticipantsDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        participants={participants}
        travelers={trip.travelers ?? participants.length}
        mode="settlements"
        onSave={handleSave}
        onRemoveParticipant={handleRemove}
      />
    </Container>
  );
}

function LoadingState() {
  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3">
        <div className="animate-pulse rounded-xl bg-[#E9E3D9] h-10 w-60" />
        <div className="animate-pulse rounded-xl bg-[#E9E3D9] h-5 w-[320px]" />
      </div>
      <div className="mt-8 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse rounded-xl bg-[#E9E3D9] h-16" />
        ))}
      </div>
    </main>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('Settlements');

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6">
      <Card className="border-[#E8D7D2] bg-white">
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FBEAE6] text-accent mb-4">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-foreground">{t('error.title')}</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">{t('error.description')}</p>
          <Button onClick={onRetry} className="mt-6 w-full sm:w-auto">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('error.retry')}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

function EmptyState({ onSetupParticipants }: { onSetupParticipants: () => void }) {
  const t = useTranslations('Settlements');
  const p = useTranslations('Participants');

  return (
    <Card className="border-dashed border-[#DDD6CA] bg-white/60">
      <CardContent className="px-6 py-14 sm:px-10 text-center">
        <h2 className="text-xl font-bold text-foreground">{t('empty.title')}</h2>
        <p className="mt-2 max-w-md mx-auto text-sm text-muted-foreground">{t('empty.description')}</p>
        <Button type="button" onClick={onSetupParticipants} className="mt-6 w-full sm:w-auto">
          <Settings className="h-4 w-4 mr-2" />
          {p('settings')}
        </Button>
      </CardContent>
    </Card>
  );
}

function AllSettledState() {
  const t = useTranslations('Settlements');

  return (
    <Card className="border-dashed border-[#DDD6CA] bg-white/60">
      <CardContent className="px-6 py-14 sm:px-10 text-center">
        <h2 className="text-xl font-bold text-foreground">{t('allSettled.title')}</h2>
        <p className="mt-2 max-w-md mx-auto text-sm text-muted-foreground">{t('allSettled.description')}</p>
      </CardContent>
    </Card>
  );
}

interface SettlementCardProps {
  settlement: Settlement;
  currency: string;
  formatAmount: (amount: number) => string;
  onPay: (id: string) => void;
  isPaying: boolean;
}

function SettlementCard({ settlement, currency, formatAmount, onPay, isPaying }: SettlementCardProps) {
  const t = useTranslations('Settlements');
  const isPaid = settlement.status === 'paid';
  const isPayingThis = isPaying;

  return (
    <Card className={cn('transition-colors duration-200', isPaid ? 'border-muted/50 bg-muted/30' : '')}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium">
              {settlement.from.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-muted-foreground">{settlement.from.name}</span>
          </div>
          <span className="text-xs font-medium text-muted-foreground">→</span>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium">
              {settlement.to.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-muted-foreground">{settlement.to.name}</span>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div>
            <span className="text-2xl font-bold text-foreground">
              {formatAmount(settlement.amount)}
            </span>
            <span className="ml-1 text-sm font-medium text-muted-foreground">{currency}</span>
          </div>

          {isPaid ? (
            <Badge variant="success" className="text-xs">
              {t('paid')}
            </Badge>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => onPay(settlement.id)}
              disabled={isPayingThis}
              className="text-xs"
            >
              {isPayingThis ? '...' : t('pay')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SettlementsList({
  settlements,
  currency,
  formatAmount,
  onPay,
  isPaying,
}: {
  settlements: Settlement[];
  currency: string;
  formatAmount: (amount: number) => string;
  onPay: (id: string) => void;
  isPaying: boolean;
}) {
  const t = useTranslations('Settlements');

  return (
    <section className="space-y-3">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">
            {t('list.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {settlements.map((settlement) => (
              <SettlementCard
                key={settlement.id}
                settlement={settlement}
                currency={currency}
                formatAmount={formatAmount}
                onPay={onPay}
                isPaying={isPaying}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
