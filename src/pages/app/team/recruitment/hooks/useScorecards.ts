import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { getScorecardAggregation, submitScorecard } from '../api/scorecards';
import { ScorecardWritePayload } from '../types/scorecards';

const AGG_KEY = 'recruitment-scorecard-aggregation';

export const useScorecardAggregation = (applicationId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [AGG_KEY, activeDepartmentId, applicationId],
    queryFn: () => getScorecardAggregation(activeDepartmentId as string, applicationId as string),
    enabled: !!activeDepartmentId && !!applicationId,
  });
};

export const useSubmitScorecard = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ applicationId, payload }: { applicationId: string; payload: ScorecardWritePayload }) =>
      submitScorecard(activeDepartmentId as string, applicationId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
      client.invalidateQueries({ queryKey: [AGG_KEY] });
    },
  });
};
