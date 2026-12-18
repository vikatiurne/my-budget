'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, AlertCircle, RefreshCw, Settings, Plus, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/UI/button';
import { Card, CardContent } from '@/components/UI/card';
import Container from '@/components/containers/Container';
import { useTripBudget } from '@/modules/trip-budget/hooks/useTripBudget';
import { ParticipantsDialog } from '@/modules/trip-budget/ParticipantsDialog';
import { putParticipants } from '@/utils/api';
import type { Participant } from '@/modules/trip-budget/lib/participants';
import { cn } from '@/lib/utils';

interface SettlementsPageProps {
  tripId: string;
  initialTab?: string;
}

export function SettlementsPage({ tripId, initialTab }: SettlementsPageProps) {
  const t = useTranslations('Settlements');
  const p = useTranslations('Participants');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const { data: trip, isPending, isError, refetch } = useTripBudget(tripId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>(trip?.participants ?? []);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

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

  // Initialize active tab from URL or fall back to first participant.
  useEffect(() => {
    const urlTab = searchParams.get('tab');
    const existing = participants.find((p) => p.id === urlTab);
    const startTab = existing ? existing.id : (participants[0]?.id ?? null);
    if (initialTab && participants.some((p) => p.id === initialTab)) {
      setActiveTabId(initialTab);
    } else {
      setActiveTabId(startTab);
    }
  }, [participants, initialTab, searchParams]);

  // Keep URL in sync when activeTabId changes.
  const setActiveTab = useCallback(
    (id: string) => {
      setActiveTabId(id);
      router.push(`?tab=${encodeURIComponent(id)}`, { scroll: false });
    },
    [router],
  );

  if (isPending) {
    return <LoadingState />;
  }

  if (isError || !trip) {
    return <ErrorState onRetry={refetch} />;
  }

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
    // Локальне видалення одного рядка за ідентифікатором. Сервер синхронізується на «Зберегти» (PUT повним списком).
    // Так не губимо ще не збережені поля та не робимо server DELETE посеред редагування.
    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
  };

  const tripParticipants = trip?.participants ?? [];
  const hasParticipants = tripParticipants.length > 0;

  return (
    <Container>
      <div className="flex items-center justify-between gap-2 mb-4">
        <Link
          href={`/${locale}/travels`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('back')}
        </Link>

      
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('title')}</h1>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDialogOpen(true)}
            aria-label={p('title')}
            className="hidden sm:inline-flex"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('subtitle', { trip: trip.title, currency: trip.currency ?? '-' })}
        </p>
      </div>

      {!hasParticipants ? (
        <EmptyState onSetupParticipants={() => setDialogOpen(true)} />
      ) : (
        <>
          <ParticipantTabs participants={tripParticipants} activeTabId={activeTabId ?? ''} onSelectTab={setActiveTab} />
          <ActiveTabCard participant={tripParticipants.find((p) => p.id === activeTabId)} />
        </>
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

function ParticipantTabs({
  participants,
  activeTabId,
  onSelectTab,
}: {
  participants: Participant[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
}) {
  const t = useTranslations('Settlements');

  return (
    <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div  role="tablist"
      aria-label={t('tabs.title')} className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
      {participants.map((participant) => {
        const isActive = participant.id === activeTabId;
        return (
          <button
            key={participant.id}
            role="tab"
            aria-selected={isActive}
            aria-controls={`tab-panel-${participant.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelectTab(participant.id)}
           className={cn(
                    'inline-flex shrink-0 items-center rounded-full px-3.5 py-2 text-sm font-medium transition',
                    isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80',
                  )}
          >
            {participant.name.toUpperCase()}
          </button>
        );
      })}
    </div>
    </div>
  );
}

function ActiveTabCard({ participant }: { participant: Participant | undefined }) {
  const t = useTranslations('Settlements');

  if (!participant) {
    return null;
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {t('activeTab.title', { name: participant.name.toUpperCase() })}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('activeTab.subtitle')}</p>
          </div>
          <Button type="button" size="sm" onClick={() => {}}>
            <Plus className="h-3.5 w-3.5 mr-2" />
            {t('activeTab.addExpense')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
