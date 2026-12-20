import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { useRef } from 'react';
import {
  createJobFromTemplate,
  createTemplate,
  createTemplateTranslation,
  deleteTemplate,
  duplicateTemplate,
  getTemplate,
  listJobTemplates,
  updateTemplate,
  updateTemplateTranslation,
} from '../api/jobTemplates';
import { TemplateListParams, TemplateTranslationPayload, TemplateWritePayload } from '../types/jobTemplates';

const KEY = 'recruitment-job-templates';

export const useJobTemplates = (params: TemplateListParams = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listJobTemplates(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useJobTemplate = (id?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'detail', id],
    queryFn: () => getTemplate(activeDepartmentId as string, id as string),
    enabled: !!activeDepartmentId && !!id,
  });
};

export const useCreateJobTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (p: TemplateWritePayload) => createTemplate(activeDepartmentId as string, p),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateJobTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TemplateWritePayload> }) =>
      updateTemplate(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteJobTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteTemplate(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDuplicateJobTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => duplicateTemplate(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateJobTemplateTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ templateId, payload }: { templateId: string; payload: TemplateTranslationPayload }) =>
      createTemplateTranslation(activeDepartmentId as string, templateId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateJobTemplateTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({
      templateId,
      translationId,
      payload,
    }: {
      templateId: string;
      translationId: string;
      payload: Partial<TemplateTranslationPayload>;
    }) => updateTemplateTranslation(activeDepartmentId as string, templateId, translationId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateJobFromTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => createJobFromTemplate(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: ['recruitment-jobs'] }),
  });
};

export const useSaveJobTemplate = (templateId?: string, translationId?: string | null) => {
  const create = useCreateJobTemplate();
  const update = useUpdateJobTemplate();
  const createTranslation = useCreateJobTemplateTranslation();
  const updateTranslation = useUpdateJobTemplateTranslation();
  const createdId = useRef<string | null>(null);
  return useMutation({
    mutationFn: async ({
      meta,
      translation,
    }: {
      meta: TemplateWritePayload;
      translation: TemplateTranslationPayload;
    }) => {
      const existingId = templateId ?? createdId.current;
      const id = existingId ?? (await create.mutateAsync(meta)).id;
      createdId.current = id;
      if (existingId) await update.mutateAsync({ id, payload: meta });
      if (translationId) {
        await updateTranslation.mutateAsync({ templateId: id, translationId, payload: translation });
      } else {
        await createTranslation.mutateAsync({ templateId: id, payload: translation });
      }
    },
  });
};
