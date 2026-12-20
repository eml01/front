import api from '@/api';
import { CreateFolderPayload, DriveFolder, UpdateFolderPayload } from '../types';

export const createFolder = async (payload: CreateFolderPayload) => {
  const { response } = await api<{ data: DriveFolder }>('drive/folders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const updateFolder = async (folderId: string, payload: UpdateFolderPayload) => {
  const { response } = await api<{ data: DriveFolder }>(`drive/folders/${folderId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const deleteFolder = async (folderId: string) => {
  const { response } = await api<null>(`drive/folders/${folderId}`, {
    method: 'DELETE',
  });
  return response;
};

export const getFolders = async () => {
  const { response } = await api<{ data: DriveFolder[] }>('drive/folders', {
    method: 'GET',
  });
  return response.data;
};
