import api from '@/api';

export const generateHrSheets = async (start: string) => {
  const { response } = await api<null>('hr-sheets/generate', {
    method: 'POST',
    body: JSON.stringify({ start }),
  });

  return response;
};
