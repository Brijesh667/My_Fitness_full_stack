import { useQuery } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';
import { todayKey } from '@/lib/dates';
import type { AnalyticsSummary, HeatmapResponse, ProgressWeek } from '@/lib/types';

export function useAnalytics(range: 'week' | 'month') {
  return useQuery({
    queryKey: ['analytics', range],
    queryFn: () =>
      apiGet<AnalyticsSummary>('/analytics/summary', { params: { range, date: todayKey() } })
  });
}

export function useHeatmap(days = 120) {
  return useQuery({
    queryKey: ['analytics', 'heatmap', days],
    queryFn: () => apiGet<HeatmapResponse>('/analytics/heatmap', { params: { days } })
  });
}

export function useProgressWeek(date = todayKey()) {
  return useQuery({
    queryKey: ['progress-week', date],
    queryFn: () => apiGet<ProgressWeek>('/progress/week', { params: { date } }),
    staleTime: 5 * 60_000
  });
}

export function useProgressSuggestions(date = todayKey()) {
  return useQuery({
    queryKey: ['progress-suggestions', date],
    queryFn: () =>
      apiPost<{ suggestions: ProgressWeek['suggestions'] }>('/progress/suggestions', { date }).then(
        (data) => data.suggestions
      ),
    staleTime: 60 * 60_000
  });
}
