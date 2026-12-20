import apiV3 from '@/api/v3';
import {
  PayslipBatchAssignRequest,
  PayslipBatchAssignResponse,
  PayslipExtractAllResponse,
  PayslipExtractResponse,
  PayslipHistoryResponse,
  PayslipListResponse,
  PayslipLogResponse,
  PayslipUploadResponse,
  ValidateNationalNumberRequest,
  ValidateNationalNumberResponse,
} from '../types/payslips.types';

export type { PayslipStatus } from '../types/payslips.types';

export const uploadPayslipFile = async (
  file: File,
  departmentId: number,
  monthYear: string,
  country: string,
): Promise<PayslipUploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('departmentId', String(departmentId));
  formData.append('monthYear', monthYear);
  formData.append('country', country);

  const { response } = await apiV3<PayslipUploadResponse>('v3/payslips/upload', {
    method: 'POST',
    body: formData,
  });

  return response;
};

export const extractPayslip = async (
  payslipFileId: number,
  departmentId: number,
  model?: string,
): Promise<PayslipExtractResponse> => {
  const { response } = await apiV3<PayslipExtractResponse>(`v3/payslips/${payslipFileId}/extract`, {
    method: 'POST',
    body: JSON.stringify({
      department_id: departmentId,
      model,
    }),
  });

  return response;
};

export const extractAllPayslips = async (
  logId: number,
  departmentId: number,
  limit?: number,
  model?: string,
): Promise<PayslipExtractAllResponse> => {
  const { response } = await apiV3<PayslipExtractAllResponse>(`v3/payslips/log/${logId}/extract-all`, {
    method: 'POST',
    body: JSON.stringify({
      department_id: departmentId,
      limit,
      model,
    }),
  });

  return response;
};

export const getPayslipsList = async (
  departmentId: number,
  limit?: number,
  filters?: PayslipStatus[],
  recordId?: number,
): Promise<PayslipListResponse> => {
  const params = new URLSearchParams();
  params.append('department_id', String(departmentId));
  if (limit) params.append('limit', String(limit));
  if (filters && filters.length > 0) {
    filters.forEach((filter) => params.append('filter[]', filter));
  }
  if (recordId) params.append('record_id', String(recordId));

  const { response } = await apiV3<PayslipListResponse>(`v3/payslips/list?${params.toString()}`);

  return response;
};

export const assignPayslip = async (
  payslipFileId: number,
  recordId: number,
  uploadToUser: boolean = true,
): Promise<{ success: boolean; message: string; data: any }> => {
  const { response } = await apiV3(`v3/payslips/${payslipFileId}/assign`, {
    method: 'POST',
    body: JSON.stringify({
      recordId,
      uploadToUser,
    }),
  });

  return response;
};

export const batchAssignPayslips = async (request: PayslipBatchAssignRequest): Promise<PayslipBatchAssignResponse> => {
  const { response } = await apiV3<PayslipBatchAssignResponse>('v3/payslips/batch-assign', {
    method: 'POST',
    body: JSON.stringify(request),
  });

  return response;
};

export const getPayslipsHistory = async (departmentId?: number, limit?: number): Promise<PayslipHistoryResponse> => {
  const params = new URLSearchParams();
  if (departmentId) params.append('department_id', String(departmentId));
  if (limit) params.append('limit', String(limit));

  const { response } = await apiV3<PayslipHistoryResponse>(`v3/payslips/history?${params.toString()}`);

  return response;
};

export const getPayslipLog = async (logId: number): Promise<PayslipLogResponse> => {
  const { response } = await apiV3<PayslipLogResponse>(`v3/payslips/log/${logId}`);

  return response;
};

export const approvePayslip = async (
  payslipFileId: number,
  departmentId: number,
): Promise<{ success: boolean; message: string; data: any }> => {
  const { response } = await apiV3(`v3/payslips/${payslipFileId}/approve`, {
    method: 'POST',
    body: JSON.stringify({
      department_id: departmentId,
    }),
  });

  return response;
};

export const unapprovePayslip = async (
  payslipFileId: number,
  departmentId: number,
): Promise<{ success: boolean; message: string; data: any }> => {
  const { response } = await apiV3(`v3/payslips/${payslipFileId}/unapprove`, {
    method: 'POST',
    body: JSON.stringify({
      department_id: departmentId,
    }),
  });

  return response;
};

export const validateNationalNumber = async (
  request: ValidateNationalNumberRequest,
): Promise<ValidateNationalNumberResponse> => {
  const { response } = await apiV3<ValidateNationalNumberResponse>('v3/payslips/validate-national-number', {
    method: 'POST',
    body: JSON.stringify(request),
  });

  return response;
};
