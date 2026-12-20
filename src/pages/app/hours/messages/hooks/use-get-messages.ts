import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getMessages } from '../api';
import { GetMessagesParams, V4MessagesResponse } from '../types';

export const useGetMessages = (
  params?: GetMessagesParams,
): {
  messages: V4MessagesResponse['data'];
  meta: V4MessagesResponse['meta'] | undefined;
  loading: boolean;
  isForbidden: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data, isFetching, error } = useQuery({
    queryKey: [
      'get-messages',
      activeDepartmentId,
      params?.page,
      params?.perPage,
      params?.sortBy,
      params?.sortDirection,
      params?.status,
    ],
    queryFn: () => getMessages(params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });

  return {
    messages: data?.data || [],
    meta: data?.meta,
    loading: isFetching,
    isForbidden: (error as any)?.status === 403,
  };
};
