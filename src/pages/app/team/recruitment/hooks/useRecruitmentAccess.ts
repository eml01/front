import { RecruitmentAccess } from '@/pages/app/team/recruitment/types';
import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { listJobs } from '../api/jobs';

// The API names the reason in `code`; `message` is translated text.
const forbiddenReason = (e: unknown): RecruitmentAccess | null => {
  const err = e as { status?: number; response?: { code?: string } | null };
  if (err?.status !== 403) return null;
  const code = err.response?.code;
  return code === 'pack_required' || code === 'forbidden_department' ? code : 'forbidden_platform';
};

export const useRecruitmentAccess = (): RecruitmentAccess => {
  const { activeDepartmentId } = useAppState();
  const query = useQuery({
    queryKey: ['recruitment-access', activeDepartmentId],
    queryFn: () => listJobs(activeDepartmentId as string, { perPage: 1 }),
    enabled: !!activeDepartmentId,
    retry: false,
  });

  if (query.isLoading || !activeDepartmentId) return 'loading';
  if (query.isError) return forbiddenReason(query.error) ?? 'error';
  return 'ok';
};
