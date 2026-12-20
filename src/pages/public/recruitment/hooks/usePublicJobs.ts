import { PublicJob } from '@/pages/public/recruitment/types';
import { useQuery } from '@tanstack/react-query';
import { getPublicJob, listPublicJobs } from '../api';

const KEY = 'public-recruitment-jobs';

type ListResult = {
  jobs: PublicJob[];
  loading: boolean;
  error: boolean;
};

export const usePublicJobs = (departmentId: string, lang?: string): ListResult => {
  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: [KEY, departmentId, lang ?? ''],
    queryFn: () => listPublicJobs(departmentId, lang),
    enabled: !!departmentId,
  });
  return { jobs: data ?? [], loading: isLoading && isFetching, error: isError };
};

type JobResult = {
  job: PublicJob | null;
  loading: boolean;
  error: boolean;
  /** The offer itself is gone, as opposed to the request having failed: a
      link kept in a pocket deserves a different answer than a flaky network. */
  notFound: boolean;
};

export const usePublicJob = (idOrSlug: string, lang?: string): JobResult => {
  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: [KEY, 'detail', idOrSlug, lang ?? ''],
    queryFn: () => getPublicJob(idOrSlug, lang),
    enabled: !!idOrSlug,
    retry: (count, err) => (err as { status?: number })?.status !== 404 && count < 2,
  });
  const status = (error as { status?: number } | null)?.status;
  return { job: data ?? null, loading: isLoading && isFetching, error: isError, notFound: status === 404 };
};
