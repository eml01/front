import recruitmentApi from '@/api/recruitment';
import { FormField, FormFieldTranslation, Wrapped } from '@/pages/app/team/recruitment/types';
import {
  FieldTranslationWritePayload,
  FormFieldResource,
  FormFieldTranslationResource,
  FormFieldWritePayload,
} from '../types/formFields';

const mapField = (r: FormFieldResource): FormField => ({
  id: r.id ?? '',
  isDefault: r.isDefault ?? false,
  isActive: r.isActive ?? true,
  departmentId: r.departmentId,
  jobId: r.jobId,
  sectionId: r.sectionId,
  countryCode: r.countryCode,
  name: r.name,
  label: r.label,
  placeholder: r.placeholder,
  helpText: r.helpText,
  type: r.type === 'select' ? 'dropdown' : r.type,
  isRequired: r.isRequired,
  isVisible: r.isVisible,
  order: r.order,
  options: r.options ? r.options.map((o) => ({ id: o.id, label: o.label, value: o.value, order: o.order })) : null,
  translations: r.translations?.map((tr) => ({ languageId: tr.languageId, label: tr.label })),
});

export const listFormFields = async (departmentId: string): Promise<FormField[]> => {
  const { response } = await recruitmentApi<{ data: FormFieldResource[] }>(`${departmentId}/form-fields`);
  return response.data.map(mapField).sort((a, b) => a.order - b.order);
};

export const createFormField = async (departmentId: string, payload: FormFieldWritePayload): Promise<FormField> => {
  const { response } = await recruitmentApi<Wrapped<FormFieldResource>>(`${departmentId}/form-fields`, {
    method: 'POST',
    body: JSON.stringify({ departmentId, ...payload }),
  });
  return mapField(response.data);
};

export const updateFormField = async (
  departmentId: string,
  id: string,
  payload: Partial<FormFieldWritePayload>,
): Promise<FormField> => {
  const { response } = await recruitmentApi<Wrapped<FormFieldResource>>(`${departmentId}/form-fields/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapField(response.data);
};

export const deleteFormField = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/form-fields/${id}`, { method: 'DELETE' });
};

export const reorderFormFields = async (departmentId: string, orderedIds: string[]): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/form-fields/reorder`, {
    method: 'POST',
    body: JSON.stringify({
      departmentId,
      fieldOrders: orderedIds.map((id, order) => ({ id, order })),
    }),
  });
};

const mapTranslation = (r: FormFieldTranslationResource): FormFieldTranslation => ({
  id: r.id,
  formFieldId: r.formFieldId,
  languageId: r.languageId,
  label: r.label,
  placeholder: r.placeholder ?? null,
  helpText: r.helpText ?? null,
});

export const listFieldTranslations = async (departmentId: string, fieldId: string): Promise<FormFieldTranslation[]> => {
  const { response } = await recruitmentApi<{ data: FormFieldTranslationResource[] }>(
    `${departmentId}/form-fields/${fieldId}/translations`,
  );
  return response.data.map(mapTranslation);
};

export const createFieldTranslation = async (
  departmentId: string,
  fieldId: string,
  payload: FieldTranslationWritePayload,
): Promise<FormFieldTranslation> => {
  const { response } = await recruitmentApi<Wrapped<FormFieldTranslationResource>>(
    `${departmentId}/form-fields/${fieldId}/translations`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return mapTranslation(response.data);
};

export const updateFieldTranslation = async (
  departmentId: string,
  fieldId: string,
  translationId: string,
  payload: Partial<FieldTranslationWritePayload>,
): Promise<FormFieldTranslation> => {
  const { response } = await recruitmentApi<Wrapped<FormFieldTranslationResource>>(
    `${departmentId}/form-fields/${fieldId}/translations/${translationId}`,
    { method: 'PUT', body: JSON.stringify(payload) },
  );
  return mapTranslation(response.data);
};

export const deleteFieldTranslation = async (
  departmentId: string,
  fieldId: string,
  translationId: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/form-fields/${fieldId}/translations/${translationId}`, {
    method: 'DELETE',
  });
};

export const setDefaultFieldVisible = async (departmentId: string, key: string, isVisible: boolean): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/form-fields/default/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ isVisible }),
  });
};
