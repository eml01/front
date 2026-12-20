import { useAppState } from '@/hooks/use-app-state';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { editContractTemplate, getContractTemplate } from '../api';
import { V4ContractTemplate, V4ManageContractTemplatePayload } from '../types/contract-templates.types';

export const useContractTemplateZones = (templateId: string) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const queryClient = useQueryClient();
  const { activeDepartmentId } = useAppState();

  const { data: contractTemplate = null, isLoading } = useQuery({
    queryKey: ['get-contract-template', activeDepartmentId, templateId],
    queryFn: () => getContractTemplate(templateId),
    refetchInterval: (data: V4ContractTemplate | undefined) =>
      data && data.type === 'zoned' && (!data.images || data.images.length === 0) ? 4000 : false,
  });

  const buildPayload = (zones: V4DocumentZone[]): V4ManageContractTemplatePayload => ({
    name: contractTemplate!.name,
    type: 'zoned',
    file: contractTemplate!.documentFileId,
    fields: contractTemplate!.fields,
    zones,
  });

  const { mutate: saveZones, isLoading: saving } = useMutation({
    mutationFn: (zones: V4DocumentZone[]) => editContractTemplate(templateId, buildPayload(zones)),
    onSuccess: () => {
      message.success(t('documents.zones.saved'));
      queryClient.invalidateQueries(['get-contract-template', activeDepartmentId, templateId]);
      queryClient.invalidateQueries(['get-contract-templates', activeDepartmentId]);
    },
  });

  const { mutate: convertToZoned, isLoading: converting } = useMutation({
    mutationFn: () => editContractTemplate(templateId, buildPayload([])),
    onSuccess: () => {
      queryClient.invalidateQueries(['get-contract-template', activeDepartmentId, templateId]);
    },
  });

  return {
    contractTemplate,
    loading: isLoading,
    saveZones,
    saving,
    convertToZoned,
    converting,
  };
};
