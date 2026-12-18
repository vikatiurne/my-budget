'use client';

import { useState, useCallback, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/UI/button';
import { Input } from '@/components/UI/input';
import { ResponsiveDialog } from './ui/ResponsiveDialog';
import { cn } from '@/lib/utils';
import type { Participant } from './lib/participants';

interface ParticipantsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participants: Participant[];
  travelers?: number;
  onSave: (participants: Participant[]) => void;
  mode?: 'calculator' | 'settlements';
  onRemoveParticipant?: (participantId: string) => void;
}

export function ParticipantsDialog({
  open,
  onOpenChange,
  participants: initialParticipants,
  travelers = 0,
  onSave,
  mode = 'calculator',
  onRemoveParticipant,
}: ParticipantsDialogProps) {
  const t = useTranslations('Participants');
  const allowAddRemove = mode === 'settlements';
  const [participants, setParticipants] = useState<Participant[]>(() => initialParticipants.map((p) => ({ ...p })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!open || initialized) return;
    const targetCount = mode === 'calculator' ? Math.max(1, travelers) : Math.max(1, initialParticipants.length);
    const next = initialParticipants.map((p) => ({ ...p })).slice(0, targetCount);
    while (next.length < targetCount) {
      next.push({ id: crypto.randomUUID(), name: '' });
    }
    setParticipants(next);
    setErrors({});
    setInitialized(true);
  }, [open, initialParticipants, travelers, initialized, mode]);

  useEffect(() => {
    if (!open) setInitialized(false);
  }, [open]);

  const validate = useCallback((): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmed = participants.map((p) => p.name.trim());
    let hasError = false;

    if (mode === 'calculator') {
      setErrors(nextErrors);
      return !hasError;
    }

    for (const participant of participants) {
      const trimmedName = participant.name.trim();
      if (!trimmedName) {
        nextErrors[`name-${participant.id}`] = t('errors.emptyName');
        hasError = true;
        continue;
      }
      if (trimmed.indexOf(trimmedName) !== trimmed.lastIndexOf(trimmedName)) {
        nextErrors[`name-${participant.id}`] = t('errors.duplicate');
        hasError = true;
      }
    }

    setErrors(nextErrors);
    return !hasError;
  }, [participants, t, mode]);

  function addField() {
    setParticipants((prev) => [...prev, { id: crypto.randomUUID(), name: '' }]);
    setErrors({});
  }

  function removeField(participantId: string) {
    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
    setErrors({});
  }

  function updateName(participantId: string, value: string) {
    setParticipants((prev) => {
      const next = [...prev];
      const idx = next.findIndex((p) => p.id === participantId);
      if (idx !== -1) next[idx] = { ...next[idx], name: value };
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`name-${participantId}`];
      return next;
    });
  }

  function handleSave() {
    if (!validate()) return;
    onSave(participants.map((p) => ({ id: p.id, name: p.name.trim() })));
    onOpenChange(false);
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      footer={
        <div className="mt-4 w-full space-y-2 shadow-inner sm:flex sm:items-center sm:justify-between sm:gap-2 sm:space-y-0">
          {allowAddRemove ? (
            <Button variant="secondary" size="sm" onClick={addField} className="w-full ">
              <Plus className="h-3.5 w-3.5" />
              {t('addField')}
            </Button>
          ) : null}
          <div className="flex flex-row gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="w-full sm:flex-1">
              {t('cancel')}
            </Button>
            <Button size="sm" onClick={handleSave} className="w-full sm:flex-1">
              {t('save')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {participants.map((participant, index) => {
          const error = errors[`name-${participant.id}`];
          return (
            <div key={participant.id} className="flex items-center gap-2 min-w-0 overflow-x-hidden">
              <span className="shrink-0 w-5 h-5 rounded-full border border-border bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground">
                {index + 1}
              </span>
              <Input
                value={participant.name}
                onChange={(event) => updateName(participant.id, event.target.value)}
                placeholder={t('placeholder', { count: index + 1 })}
                className={cn('flex-1 min-w-0', error ? 'border-red-600 focus:border-red-600' : '')}
              />
              {error && <span className="text-xs text-red-600">{error}</span>}
              {allowAddRemove && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => {
                    removeField(participant.id);
                    if (onRemoveParticipant) {
                      onRemoveParticipant(participant.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          );
        })}
        {errors.general && <p className="text-sm text-red-600">{errors.general}</p>}
      </div>
    </ResponsiveDialog>
  );
}
