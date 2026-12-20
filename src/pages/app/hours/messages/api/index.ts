import api from '@/api';
import { CreateMessagePayload, GetMessagesParams, V4MessageResponse, V4MessagesResponse } from '../types';

export const getMessages = async (params?: GetMessagesParams) => {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.perPage) queryParams.append('perPage', String(params.perPage));
  if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
  if (params?.sortDirection) queryParams.append('sortDirection', params.sortDirection);
  if (params?.status) queryParams.append('status', params.status);

  const queryString = queryParams.toString();
  const url = queryString ? `messages?${queryString}` : `messages`;

  const { response } = await api<V4MessagesResponse>(url);
  return response;
};

export const createMessage = async (payload: CreateMessagePayload) => {
  const { response } = await api<V4MessageResponse>(`messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response.data;
};

export const deleteMessage = async (messageId: string) => {
  await api<null>(`messages/${messageId}`, {
    method: 'DELETE',
  });
};
