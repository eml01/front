import { useAppState } from '@/hooks/use-app-state';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { editDocumentTemplate, getDocumentTemplate } from '../api';
import { V4DocumentTemplate, V4ManageDocumentTemplatePayload } from '../types/document-templates.types';

export const useDocumentTemplateZones = (templateId: string) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const queryClient = useQueryClient();
  const { activeDepartmentId } = useAppState();

  const { data: documentTemplate = null, isLoading } = useQuery({
    queryKey: ['get-document-template', activeDepartmentId, templateId],
    queryFn: () => getDocumentTemplate(templateId),
    refetchInterval: (data: V4DocumentTemplate | undefined) =>
      data && data.type === 'zoned' && (!data.images || data.images.length === 0) ? 4000 : false,
  });

  const buildPayload = (zones: V4DocumentZone[]): V4ManageDocumentTemplatePayload => ({
    name: documentTemplate!.name,
    type: 'zoned',
    file: documentTemplate!.documentFileId,
    fields: documentTemplate!.fields,
    zones,
  });

  const { mutate: saveZones, isLoading: saving } = useMutation({
    mutationFn: (zones: V4DocumentZone[]) => editDocumentTemplate(templateId, buildPayload(zones)),
    onSuccess: () => {
      message.success(t('documents.zones.saved'));
      queryClient.invalidateQueries(['get-document-template', activeDepartmentId, templateId]);
      queryClient.invalidateQueries(['get-document-templates', activeDepartmentId]);
    },
  });

  const { mutate: convertToZoned, isLoading: converting } = useMutation({
    mutationFn: () => editDocumentTemplate(templateId, buildPayload([])),
    onSuccess: () => {
      queryClient.invalidateQueries(['get-document-template', activeDepartmentId, templateId]);
    },
  });

  return {
    documentTemplate,
    loading: isLoading,
    saveZones,
    saving,
    convertToZoned,
    converting,
  };
};
