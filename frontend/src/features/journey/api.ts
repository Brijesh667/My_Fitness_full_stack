import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';
import type { DietPlan, Journey, JourneyTargets } from '@/lib/types';

export function useJourneyCurrent() {
  return useQuery({
    queryKey: ['journey-current'],
    queryFn: () => apiGet<{ journey: Journey | null }>('/journeys/current').then((data) => data.journey),
    staleTime: 60_000
  });
}

export function useCreateJourney() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inputs: Record<string, unknown>) =>
      apiPost<{ journey: Journey }>('/journeys', inputs).then((data) => data.journey),
    onSuccess: (journey) => {
      queryClient.setQueryData(['journey-current'], journey);
    }
  });
}

export interface GeneratedJourney {
  journey: Journey;
  targets: JourneyTargets;
  dietPlan?: DietPlan;
  workoutPlan?: {
    days: {
      day: string;
      focus: string;
      isRest: boolean;
      exercises: { name: string; targetMuscle: string; sets: number; reps: number; tag: string }[];
    }[];
  };
  citations: { source: string; chunkId: string }[];
  warnings: string[];
  disclaimer: string;
  fallback?: boolean;
  message?: string;
}

export function useGenerateJourney() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiPost<GeneratedJourney>('/journeys/generate', {}, { timeout: 115_000 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journey-current'] });
      queryClient.invalidateQueries({ queryKey: ['diet-plan-v2'] });
      queryClient.invalidateQueries({ queryKey: ['plan'] });
    }
  });
}

export function useFinishJourney() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPost<{ journey: Journey }>(`/journeys/${id}/finish`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['journey-current'] })
  });
}
