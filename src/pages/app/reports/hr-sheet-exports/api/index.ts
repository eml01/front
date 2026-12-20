import api from '@/api';
import { V4HrSheetExportsResponse } from '../types';

export const getHrSheetExports = async () => {
  const { response } = await api<V4HrSheetExportsResponse>('hr-sheets/exports');

  return response;
};
