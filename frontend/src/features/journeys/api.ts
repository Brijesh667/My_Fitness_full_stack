import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DietJourneyType } from './config';
import {
  advanceJourneyWeek,
  buildJourneyPlan,
  clearActiveGuided,
  clearOnboardingDraft,
  computeJourneyProgress,
  computeWeeklyReview,
  copyYesterdayLog,
  getCheckin,
  getDayLog,
  getJourneyMetrics,
  getJourneyProfile,
  getJourneyState,
  getLatestCheckin,
  getOnboardingDraft,
  saveDayLog,
  saveJourneyProfile,
  searchFoods,
  startJourneyRecord,
  submitCheckin,
  updateSuggestionState,
  type CheckinFormInput
} from './mock';
import { triageFor } from './triage';
import type {
  JourneyAnswers,
  JourneyCheckin,
  JourneyDayLog,
  JourneyProfile,
  JourneyState,
  JourneyStatus,
  JourneyType,
  LogSectionKey,
  OnboardingDraft,
  ProgressRange
} from './types';

const KEY = ['journey'] as const;

export function useJourneyState() {
  return useQuery({
    queryKey: [...KEY, 'state'],
    queryFn: async () => getJourneyState(),
    staleTime: 0
  });
}

export function useJourneyDraft(type: JourneyType) {
  return useQuery({
    queryKey: [...KEY, 'draft', type],
    queryFn: async () => getOnboardingDraft(type),
    staleTime: 0
  });
}

export function useJourneyProfile() {
  return useQuery({
    queryKey: [...KEY, 'profile'],
    queryFn: async () => getJourneyProfile(),
    staleTime: 0
  });
}

export function useJourneyLog(type: JourneyType, date: string) {
  return useQuery({
    queryKey: [...KEY, 'log', type, date],
    queryFn: async () => getDayLog(type, date),
    staleTime: 0
  });
}

export function useJourneyCheckin(type: JourneyType, date: string) {
  return useQuery({
    queryKey: [...KEY, 'checkin', type, date],
    queryFn: async () => getCheckin(type, date),
    staleTime: 0
  });
}

export function useLatestCheckin(type: JourneyType) {
  return useQuery({
    queryKey: [...KEY, 'latest-checkin', type],
    queryFn: async () => getLatestCheckin(type),
    staleTime: 0
  });
}

export function useJourneyMetrics(type: JourneyType) {
  return useQuery({
    queryKey: [...KEY, 'metrics', type],
    queryFn: async () => getJourneyMetrics(type),
    staleTime: 0
  });
}

export function useJourneyReview(type: DietJourneyType, week: number) {
  return useQuery({
    queryKey: [...KEY, 'review', type, week],
    queryFn: async () => {
      const state = getJourneyState();
      return computeWeeklyReview(type, state.records[type], getJourneyProfile(), week);
    },
    staleTime: 0
  });
}

export function useJourneyProgress(type: DietJourneyType, range: ProgressRange) {
  return useQuery({
    queryKey: [...KEY, 'progress', type, range],
    queryFn: async () => {
      const state = getJourneyState();
      return computeJourneyProgress(type, state.records[type], getJourneyProfile(), range);
    },
    staleTime: 0
  });
}

export function useFoodSearch(query: string, section?: LogSectionKey) {
  return useQuery({
    queryKey: [...KEY, 'food-search', query, section ?? 'all'],
    queryFn: async () => searchFoods(query, section),
    staleTime: 60_000
  });
}

export interface StartJourneyInput {
  type: JourneyType;
  answers: JourneyAnswers;
  status?: JourneyStatus;
  preserveProgress?: boolean;
}

export function useStartJourney() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StartJourneyInput) => {
      const triage = triageFor(input.type, input.answers);
      const plan = buildJourneyPlan(input.type, input.answers);
      const state = startJourneyRecord({
        type: input.type,
        answers: input.answers,
        triage,
        plan,
        status: input.status,
        preserveProgress: input.preserveProgress
      });
      clearOnboardingDraft(input.type);
      return { state, triage, plan };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useClearActiveGuided() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      clearActiveGuided();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useNextJourneyWeek(type: JourneyType) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => advanceJourneyWeek(type),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useSaveDayLog(type: JourneyType, date: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (log: JourneyDayLog) => {
      saveDayLog(type, date, log);
      return log;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useCopyYesterdayLog(type: JourneyType, date: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => copyYesterdayLog(type, date),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useSubmitCheckin(type: DietJourneyType, date: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CheckinFormInput): Promise<JourneyCheckin> => {
      await new Promise((resolve) => setTimeout(resolve, 650));
      return submitCheckin(type, date, input);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useSuggestionAction(type: DietJourneyType, date: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; action: 'accept' | 'skip' }) =>
      updateSuggestionState(type, date, input.id, input.action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export function useSaveJourneyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<JourneyProfile>) => saveJourneyProfile(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY] })
  });
}

export type { OnboardingDraft, JourneyState };
