import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  createFieldTranslation,
  createFormField,
  deleteFieldTranslation,
  deleteFormField,
  listFieldTranslations,
  listFormFields,
  reorderFormFields,
  setDefaultFieldVisible,
  updateFieldTranslation,
  updateFormField,
} from '../api/formFields';
import { FieldTranslationWritePayload, FormFieldWritePayload, LangCode, Suggestion } from '../types/formFields';
import { CONTENT_LANGUAGES } from '../constants';
import { slugify } from '../utils/formBuilder';

const KEY = 'recruitment-form-fields';
const TRANSLATIONS_KEY = 'recruitment-form-field-translations';

export const useFormFields = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId],
    queryFn: () => listFormFields(activeDepartmentId as string),
    enabled: !!activeDepartmentId,
  });
};

export const useCreateFormField = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (p: FormFieldWritePayload) => createFormField(activeDepartmentId as string, p),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateFormField = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<FormFieldWritePayload> }) =>
      updateFormField(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteFormField = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteFormField(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useReorderFormFields = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (ids: string[]) => reorderFormFields(activeDepartmentId as string, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateFieldTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ fieldId, payload }: { fieldId: string; payload: FieldTranslationWritePayload }) =>
      createFieldTranslation(activeDepartmentId as string, fieldId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: [TRANSLATIONS_KEY] });
    },
  });
};

export const useSetDefaultFieldVisible = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ key, isVisible }: { key: string; isVisible: boolean }) =>
      setDefaultFieldVisible(activeDepartmentId as string, key, isVisible),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useFieldTranslations = (fieldId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [TRANSLATIONS_KEY, activeDepartmentId, fieldId],
    queryFn: () => listFieldTranslations(activeDepartmentId as string, fieldId as string),
    enabled: !!activeDepartmentId && !!fieldId,
  });
};

export const useAddFieldTranslation = (fieldId: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: FieldTranslationWritePayload) =>
      createFieldTranslation(activeDepartmentId as string, fieldId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [TRANSLATIONS_KEY, activeDepartmentId, fieldId] }),
  });
};

export const useUpdateFieldTranslation = (fieldId: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<FieldTranslationWritePayload> }) =>
      updateFieldTranslation(activeDepartmentId as string, fieldId, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [TRANSLATIONS_KEY, activeDepartmentId, fieldId] }),
  });
};

export const useDeleteFieldTranslation = (fieldId: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteFieldTranslation(activeDepartmentId as string, fieldId, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [TRANSLATIONS_KEY, activeDepartmentId, fieldId] }),
  });
};

export const useAddSuggestion = () => {
  const createField = useCreateFormField();
  const createTranslation = useCreateFieldTranslation();
  return useMutation({
    mutationFn: async ({ suggestion, order }: { suggestion: Suggestion; order: number }) => {
      const field = await createField.mutateAsync({
        name: suggestion.name,
        label: suggestion.labels.en,
        type: suggestion.type,
        order,
        options: suggestion.options?.map((label, i) => ({ label, value: slugify(label), order: i })),
      });
      await Promise.all(
        CONTENT_LANGUAGES.filter((l) => l.code !== 'en').map((l) =>
          createTranslation.mutateAsync({
            fieldId: field.id,
            payload: { languageId: l.id, label: suggestion.labels[l.code as LangCode] },
          }),
        ),
      );
    },
  });
};
