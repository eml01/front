import {
  getDimonaCertificatePrompt,
  postDimonaCertificateEvent,
  postDimonaCertificateRiskAcknowledgement,
  postDimonaCredentials,
} from '@/api/dimona-certificate';
import { useAppState } from '@/hooks/use-app-state';
import { DimonaCertificateEvent, DimonaCertificateStep } from '@/types/dimona-certificate.model';
import { useMutation, useQuery } from '@tanstack/react-query';

export const useDimonaCertificatePrompt = () => {
  const { activeDepartmentId } = useAppState();

  return useQuery({
    queryKey: ['dimona-certificate-prompt', activeDepartmentId],
    queryFn: getDimonaCertificatePrompt,
    enabled: !!activeDepartmentId,
    // The renewal is an account-level state that only changes when somebody acts
    // in this very screen, so there is nothing to gain from refetching it.
    refetchOnWindowFocus: false,
  });
};

export const useLogDimonaCertificateEvent = () =>
  useMutation({
    mutationFn: ({ type, step }: { type: DimonaCertificateEvent; step?: DimonaCertificateStep }) =>
      postDimonaCertificateEvent(type, step),
  });

export const useAcknowledgeDimonaCertificateRisk = () =>
  useMutation({
    mutationFn: (confirmation: string) => postDimonaCertificateRiskAcknowledgement(confirmation),
  });

export const useSubmitDimonaCredentials = () =>
  useMutation({
    mutationFn: (credentials: { onssId: number; clientId: string }[]) => postDimonaCredentials(credentials),
  });

