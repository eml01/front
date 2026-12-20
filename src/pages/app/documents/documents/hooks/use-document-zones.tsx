import { useAppState } from '@/hooks/use-app-state';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { editDocument, getDocument, getUploadedFilePreviews } from '../api';
import { V4ManageDocumentPayload } from '../types/documents.types';

export const useDocumentZones = (documentId: string) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const queryClient = useQueryClient();
  const { activeDepartmentId } = useAppState();

  const { data: document = null, isLoading } = useQuery({
    queryKey: ['get-document', activeDepartmentId, documentId],
    queryFn: () => getDocument(documentId),
  });

  const { data: sourcePreviews } = useQuery({
    queryKey: ['document-source-previews', activeDepartmentId, document?.documentFileId],
    queryFn: () => getUploadedFilePreviews(document!.documentFileId as string),
    enabled: !!document?.documentFileId && document?.type === 'zoned',
    refetchInterval: (data: { images?: string[] } | undefined) =>
      !data?.images || data.images.length === 0 ? 4000 : false,
  });

  const buildPayload = (zones: V4DocumentZone[]): V4ManageDocumentPayload =>
    (({
      type: 'zoned',
      file: document!.documentFileId,
      zones,
      title: document!.title,
      recipients: document!.recipients,
      signatureRequired: document!.signatureRequired,
      adminSignatureId: document!.adminSignatureId,
      templateId: document!.templateId ?? undefined,
      fileName: document!.fileName,
      expiryDate: document!.expiryDate,
    } as unknown) as V4ManageDocumentPayload);

  const { mutate: saveZones, isLoading: saving } = useMutation({
    mutationFn: (zones: V4DocumentZone[]) => editDocument(documentId, buildPayload(zones)),
    onSuccess: () => {
      message.success(t('documents.zones.saved'));
      queryClient.invalidateQueries(['get-document', activeDepartmentId, documentId]);
      history.push(`/app/documents/documents/${documentId}`);
    },
  });

  return {
    document,
    sourceImages: sourcePreviews?.images ?? [],
    loading: isLoading,
    saveZones,
    saving,
  };
};
