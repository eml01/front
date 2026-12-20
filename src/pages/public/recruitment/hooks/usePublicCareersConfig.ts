import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getPublicCareersConfig, PublicCareersConfig } from '../api';

const KEY = 'public-recruitment-careers-config';

type ConfigResult = {
  config: PublicCareersConfig | null;
  loading: boolean;
  error: boolean;
  // The identifier resolves to no company: bad slug, deleted department...
  notFound: boolean;
};

export const usePublicCareersConfig = (departmentId: string): ConfigResult => {
  const { i18n } = useTranslation();
  // Part of the key, so switching language refetches the texts instead of
  // serving the ones cached for the previous one.
  const lang = i18n.language.slice(0, 2);

  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: [KEY, departmentId, lang],
    queryFn: () => getPublicCareersConfig(departmentId, lang),
    enabled: !!departmentId,
    retry: (failureCount, err) => (err as { status?: number })?.status !== 404 && failureCount < 2,
  });
  return {
    config: data ?? null,
    loading: isLoading && isFetching,
    error: isError,
    notFound: isError && (error as { status?: number })?.status === 404,
  };
};
