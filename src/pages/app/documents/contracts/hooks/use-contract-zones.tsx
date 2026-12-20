import { useAppState } from '@/hooks/use-app-state';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { editContract, getContract, getUploadedFilePreviews } from '../api';
import { V4ManageContractPayload } from '../types/contracts.types';

export const useContractZones = (contractId: string) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const queryClient = useQueryClient();
  const { activeDepartmentId } = useAppState();

  const { data: contract = null, isLoading } = useQuery({
    queryKey: ['get-contract', activeDepartmentId, contractId],
    queryFn: () => getContract(contractId),
  });

  const { data: sourcePreviews } = useQuery({
    queryKey: ['contract-source-previews', activeDepartmentId, contract?.documentFileId],
    queryFn: () => getUploadedFilePreviews(contract!.documentFileId as string),
    enabled: !!contract?.documentFileId && contract?.type === 'zoned',
    refetchInterval: (data: { images?: string[] } | undefined) =>
      !data?.images || data.images.length === 0 ? 4000 : false,
  });

  const buildPayload = (zones: V4DocumentZone[]): V4ManageContractPayload =>
    (({
      type: 'zoned',
      file: contract!.documentFileId,
      zones,
      userRecordId: contract!.userRecordId,
      signatureId: contract!.signatureId,
      templateId: contract!.templateId ?? undefined,
      start: contract!.start,
      end: contract!.end ?? undefined,
      hoursWeek: contract!.hoursWeek,
      daysWeek: contract!.daysWeek,
      maxHoursDay: contract!.maxHoursDay,
      daysOffYear: contract!.daysOffYear,
      salaryAmountGross: contract!.salaryAmountGross,
      salaryPeriod: contract!.salaryPeriod,
      renewal:
        !contract!.sentAt && contract!.autorenew && contract!.renewPeriod
          ? { period: contract!.renewPeriod, option: contract!.renewOption }
          : null,
      dimonaWorkerType: contract!.dimonaWorkerType ?? undefined,
      dimonaPlannedHours: contract!.dimonaPlannedHours ? Number(contract!.dimonaPlannedHours) : undefined,
      workingTimePlan: contract!.workingTimePlan ?? undefined,
    } as unknown) as V4ManageContractPayload);

  const { mutate: saveZones, isLoading: saving } = useMutation({
    mutationFn: (zones: V4DocumentZone[]) => editContract(contractId, buildPayload(zones)),
    onSuccess: () => {
      message.success(t('documents.zones.saved'));
      queryClient.invalidateQueries(['get-contract', activeDepartmentId, contractId]);
      history.push(`/app/documents/contracts/${contractId}`);
    },
  });

  return {
    contract,
    sourceImages: sourcePreviews?.images ?? [],
    loading: isLoading,
    saveZones,
    saving,
  };
};
