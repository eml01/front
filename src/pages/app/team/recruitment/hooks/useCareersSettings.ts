import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { generateCareersContent, searchCareersPhotos } from '../api/careersContent';
import {
  CareersSettingsPayload,
  checkCareersSlug,
  getCareersSettings,
  setHeroFromUrl,
  translateCareersPage,
  updateCareersSettings,
  updateCareersTranslation,
  CareersTranslationPayload,
} from '../api/careersSettings';

const KEY = 'recruitment-careers-settings';

export const useCareersSettings = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId],
    queryFn: () => getCareersSettings(activeDepartmentId as string),
    enabled: !!activeDepartmentId,
  });
};

export const useUpdateCareersSettings = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: CareersSettingsPayload) => updateCareersSettings(activeDepartmentId as string, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateCareersTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (vars: { languageId: string; payload: CareersTranslationPayload }) =>
      updateCareersTranslation(activeDepartmentId as string, vars.languageId, vars.payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useTranslateCareersPage = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (targetLanguageIds: string[]) =>
      translateCareersPage(activeDepartmentId as string, targetLanguageIds),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useGenerateCareersContent = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (hints: { sector?: string; foundedYear?: number | null; tagline?: string; about?: string }) =>
      generateCareersContent(activeDepartmentId as string, hints),
  });
};

export const useCareersPhotos = (query: string, enabled: boolean) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, 'photos', activeDepartmentId, query],
    queryFn: () => searchCareersPhotos(activeDepartmentId as string, query),
    enabled: enabled && !!activeDepartmentId && query.trim().length >= 2,
    retry: false,
  });
};

export const useSlugAvailability = (slug: string, initialSlug: string | null) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, 'slug', activeDepartmentId, slug],
    queryFn: () => checkCareersSlug(activeDepartmentId as string, slug),
    // No need to ask about the untouched initial slug: it belongs to us.
    enabled: !!activeDepartmentId && slug.trim().length >= 2 && slug !== (initialSlug ?? ''),
    retry: false,
  });
};

export const useSetHeroFromUrl = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (url: string) => setHeroFromUrl(activeDepartmentId as string, url),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
