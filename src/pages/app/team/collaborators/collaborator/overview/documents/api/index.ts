import apiV3 from '@/api/v3';

export interface CustomFile {
  id: string;
  filename: string;
  url: string;
  created_by: number;
  shared: boolean;
}

export const getUserCustomFiles = async (userRecordId: string): Promise<CustomFile[]> => {
  const { response } = await apiV3<CustomFile[]>(`v3/users/${userRecordId}/custom-files`);
  return response;
};

export const uploadUserCustomFiles = async (userRecordId: string, files: File[]): Promise<void> => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append('files[]', file);
  });

  await apiV3<void>(`v3/users/${userRecordId}/custom-files`, {
    method: 'POST',
    body: formData,
  });
};

export const deleteUserCustomFile = async (userRecordId: string, fileId: string): Promise<void> => {
  await apiV3<void>(`v3/users/${userRecordId}/custom-files/${fileId}`, {
    method: 'DELETE',
  });
};

export const toggleShareUserCustomFile = async (userRecordId: string, fileId: string): Promise<void> => {
  await apiV3<void>(`v3/users/${userRecordId}/custom-files/${fileId}/share`, {
    method: 'POST',
  });
};
