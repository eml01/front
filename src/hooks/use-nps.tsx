import { getNpsPending, postNpsEvent, postNpsResponse } from '@/api/nps';
import { useAppState } from '@/hooks/use-app-state';
import { NpsEventType, NpsResponsePayload } from '@/types/nps.model';
import { useMutation, useQuery } from '@tanstack/react-query';

export const useNpsPending = () => {
  const { activeDepartmentId } = useAppState();

  return useQuery({
    queryKey: ['nps-pending', activeDepartmentId],
    queryFn: getNpsPending,
    enabled: !!activeDepartmentId,
  });
};

export const useLogNpsEvent = () =>
  useMutation({
    mutationFn: ({
      invitationId,
      eventType,
      payload,
    }: {
      invitationId: number;
      eventType: NpsEventType;
      payload?: Record<string, unknown>;
    }) => postNpsEvent(invitationId, eventType, payload),
  });

export const useSubmitNpsResponse = () =>
  useMutation({
    mutationFn: ({ invitationId, payload }: { invitationId: number; payload: NpsResponsePayload }) =>
      postNpsResponse(invitationId, payload),
  });
