import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPut } from '@/lib/api';
import type { DailyStat } from '@/lib/types';

export function useStatsRange(from: string, to: string) {
  return useQuery({
    queryKey: ['stats', from, to],
    queryFn: () =>
      apiGet<{ steps: { date: string; steps: number }[]; weights: { date: string; weightKg: number }[] }>(
        '/stats',
        { params: { from, to } }
      ),
    staleTime: 30_000
  });
}

export function useSaveSteps() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { date: string; steps: number }) =>
      apiPut<{ stat: DailyStat }>('/stats/steps', values).then((data) => data.stat),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['progress-week'] });
    }
  });
}

export function useSaveWeight() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { date: string; weightKg: number }) =>
      apiPut<{ stat: DailyStat }>('/stats/weight', values).then((data) => data.stat),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['progress-week'] });
    }
  });
}
