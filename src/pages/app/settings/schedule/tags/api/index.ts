import api from '@/api';
import { V4TagsResponse } from '@/pages/app/components/types';
import { V4CreateTagPayload, V4UpdateTagPayload } from '../types';

export const createTag = async (payload: V4CreateTagPayload) => {
  const { response } = await api<{ data: V4TagsResponse }>(`parameters/schedule/tags`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const updateTag = async (tagId: string, payload: V4UpdateTagPayload) => {
  const { response } = await api<{ data: V4TagsResponse }>(`parameters/schedule/tags/${tagId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const deleteTag = async (tagId: string, force?: boolean) => {
  const { response } = await api<null>(`parameters/schedule/tags/${tagId}`, {
    method: 'DELETE',
    body: force ? JSON.stringify({ force }) : undefined,
  });
  return response;
};
