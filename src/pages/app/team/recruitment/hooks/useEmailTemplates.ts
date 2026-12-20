import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  createEmailTemplate,
  createTemplateTranslation,
  deleteEmailTemplate,
  deleteTemplateTranslation,
  getEmailTemplate,
  listEmailTemplates,
  updateEmailTemplate,
  updateTemplateTranslation,
} from '../api/emailTemplates';
import { EmailTemplateListParams, EmailTemplateWritePayload, TranslationWritePayload } from '../types/emailTemplates';

const KEY = 'recruitment-email-templates';

export const useEmailTemplates = (params: EmailTemplateListParams = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listEmailTemplates(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
  });
};

export const useEmailTemplate = (id?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'detail', id],
    queryFn: () => getEmailTemplate(activeDepartmentId as string, id as string),
    enabled: !!activeDepartmentId && !!id,
  });
};

export const useCreateEmailTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: EmailTemplateWritePayload) => createEmailTemplate(activeDepartmentId as string, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateEmailTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<EmailTemplateWritePayload> }) =>
      updateEmailTemplate(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteEmailTemplate = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteEmailTemplate(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateEmailTemplateTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ templateId, payload }: { templateId: string; payload: TranslationWritePayload }) =>
      createTemplateTranslation(activeDepartmentId as string, templateId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateEmailTemplateTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({
      templateId,
      translationId,
      payload,
    }: {
      templateId: string;
      translationId: string;
      payload: Partial<TranslationWritePayload>;
    }) => updateTemplateTranslation(activeDepartmentId as string, templateId, translationId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteEmailTemplateTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ templateId, translationId }: { templateId: string; translationId: string }) =>
      deleteTemplateTranslation(activeDepartmentId as string, templateId, translationId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
