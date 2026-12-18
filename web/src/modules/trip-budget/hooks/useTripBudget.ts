"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getTripBudget,
  putParticipants,
  getRates,
} from "@/utils/api";
import type { Participant } from "@/modules/trip-budget/lib/participants";

export interface TripBudgetTrip {
  _id: string;
  title: string;
  currency?: string;
  participants?: Participant[];
  travelers?: number;
  status?: string;
  total?: number;
  total_amount?: number;
  personal_total?: number;
  created_at?: string;
}

export function useTripBudget(tripId: string | undefined, enabled = true) {
  return useQuery<TripBudgetTrip, Error>({
    queryKey: ["tripBudget", tripId],
    queryFn: () => getTripBudget(tripId!),
    enabled: enabled && Boolean(tripId),
    retry: false,
  });
}

export function useUpdateParticipants(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (participants: Participant[]) => putParticipants(tripId, participants),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tripBudget", tripId] });
      void queryClient.invalidateQueries({ queryKey: ["calculations"] });
    },
  });
}

export function useRates() {
  return useQuery<{ rates: Record<string, number> }, Error>({
    queryKey: ["tripBudgetRates"],
    queryFn: getRates,
    retry: false,
  });
}
