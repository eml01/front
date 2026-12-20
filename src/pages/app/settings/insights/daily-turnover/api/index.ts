import api from '@/api';
import apiV3 from '@/api/v3';
import { CopyDailyTurnoverPayload, UpdateDailyTurnoverPayload, V4DailyTurnoverResponse } from '../types';

export type LightspeedImportLogStatus = 'received' | 'processed' | 'failed';

export type LightspeedImportLog = {
  id: number;
  report_date: string | null;
  scope: string;
  section_id: number | null;
  status: LightspeedImportLogStatus;
  amount: number | null;
  error: string | null;
  received_at: string | null;
};

export type LightspeedImportLogsResponse = {
  installed: boolean;
  last_received_at: string | null;
  logs: LightspeedImportLog[];
};

export const getLightspeedImportLogs = async () => {
  const { response } = await apiV3<LightspeedImportLogsResponse>('v3/integrations/lightspeed-mail/logs');
  return response;
};

export type OdooStatusResponse = {
  installed: boolean;
};

export const getOdooStatus = async () => {
  const { response } = await apiV3<OdooStatusResponse>('v3/integrations/odoo/status');
  return response;
};

export type OdooImportTurnoverResponse = {
  success: boolean;
  date?: string;
};

export const forceImportOdooTurnover = async (date?: string) => {
  const { response } = await api<OdooImportTurnoverResponse>('integrations/odoo/import-turnovers', {
    method: 'POST',
    body: JSON.stringify(date ? { date } : {}),
  });
  return response;
};

export type ZeltyStatusResponse = {
  installed: boolean;
};

export const getZeltyStatus = async () => {
  const { response } = await apiV3<ZeltyStatusResponse>('v3/integrations/zelty/status');
  return response;
};

export const forceImportZeltyTurnover = async (start: string, end: string) => {
  const { response } = await apiV3<{ success: boolean; start?: string; end?: string }>(
    'v3/integrations/zelty/import-turnovers',
    {
      method: 'POST',
      body: JSON.stringify({ start, end }),
    },
  );
  return response;
};

/** Units other than turnover: their grid is served by V3 (department wide), same shape as the V4 turnover grid. */
export type GridUnit = 'ca' | 'table_reservations' | 'number_of_events';

const getDailyValues = async (unit: GridUnit, startDate: string, endDate: string) => {
  const { response } = await apiV3<{ data: V4DailyTurnoverResponse }>(
    `v3/insights/daily-values?type=${unit}&startDate=${startDate}&endDate=${endDate}`,
  );
  return response.data;
};

const updateDailyValues = async (
  unit: GridUnit,
  payload: UpdateDailyTurnoverPayload,
  startDate: string,
  endDate: string,
) => {
  const { response } = await apiV3<{ data: V4DailyTurnoverResponse }>(
    `v3/insights/daily-values?type=${unit}&startDate=${startDate}&endDate=${endDate}`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return response.data;
};

export const getDailyTurnover = async (
  startDate: string,
  endDate: string,
  sectionId: string | null,
  unit: GridUnit = 'ca',
) => {
  if (unit !== 'ca') {
    return getDailyValues(unit, startDate, endDate);
  }
  const { response } = await api<{ data: V4DailyTurnoverResponse }>(
    `insights?startDate=${startDate}&endDate=${endDate}${sectionId ? `&sectionId=${sectionId}` : ''}`,
  );
  return response.data;
};

export const updateDailyTurnover = async (
  payload: UpdateDailyTurnoverPayload,
  startDate: string,
  endDate: string,
  sectionId: string | null,
  unit: GridUnit = 'ca',
) => {
  if (unit !== 'ca') {
    return updateDailyValues(unit, payload, startDate, endDate);
  }
  const { response } = await api<{ data: V4DailyTurnoverResponse }>(
    `insights?startDate=${startDate}&endDate=${endDate}${sectionId ? `&sectionId=${sectionId}` : ''}`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
};

export const copyDailyTurnover = async (payload: CopyDailyTurnoverPayload) => {
  const { response } = await api<{ data: V4DailyTurnoverResponse }>(`insights/daily-turnover/copy`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export type TalanImportStatus = 'pending' | 'completed' | 'cancelled' | 'failed';

/** Which Talan export was uploaded: the hourly forecast, or the realised turnover. */
export type TalanFileType = 'budget_forecast' | 'real_turnover';

export type TalanImport = {
  id: string;
  fileType: TalanFileType;
  originalFilename: string;
  storeName: string | null;
  sectionId: string | null;
  sectionName?: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  valueColumn: string | null;
  rowsTotal: number;
  rowsCreated: number;
  rowsReplaced: number;
  status: TalanImportStatus;
  errorCode: string | null;
  errorMessage: string | null;
  uploadedBy: { id: string; name: string | null };
  createdAt: string | null;
};

/**
 * One amount column of a financial report. The column labels differ per customer
 * and per language, so the period total and a few real day values ride along:
 * they are what lets a manager recognise the turnover column.
 */
export type TalanValueColumn = {
  label: string;
  total: number;
  dayCount: number;
  sample: { date: string; amount: number }[];
  /** False for columns that hold negative or implausible amounts. */
  importable: boolean;
};

export type TalanImportPreview = {
  data: TalanImport;
  meta: {
    replaceCount: number;
    totalAmount: number;
    quotaWeekdays: string[];
    columns: TalanValueColumn[];
    /** Column retained by this department's last import, if it is still in the file. */
    selectedColumn: string | null;
    /** Column whose label reads like a turnover; a hint, never applied on its own. */
    suggestedColumn: string | null;
    /** How many days of the file carry the manager's comment. */
    commentCount: number;
  };
};

export type TalanQuotaMode = 'none' | 'update_default' | 'create_new';

export type TalanConfirmResponse = {
  data: TalanImport;
  meta: {
    quotaTemplate: { id: string; name: string; isDefault: boolean } | null;
  };
};

/**
 * Multipart upload of a Talan export. Bypasses the shared V4 helper on purpose:
 * its forced JSON content-type would break the FormData boundary. Returns the
 * pending import with its preview (nothing is written to the turnover until the
 * import is confirmed).
 */
export const uploadTalanBudgetFile = async (
  file: File,
  sectionId: string | null,
  fileType: TalanFileType = 'budget_forecast',
): Promise<TalanImportPreview> => {
  const url = new URL(`${process.env.REACT_APP_API_URL_V4}/integrations/talan/imports`);
  const departmentId = sessionStorage.getItem('activeDepartmentId') || localStorage.getItem('activeDepartmentId');
  if (departmentId) {
    url.searchParams.append('departmentId', departmentId);
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileType', fileType);
  if (sectionId) {
    formData.append('sectionId', sectionId);
  }

  const token = localStorage.getItem('accessToken');
  const impersonateToken = sessionStorage.getItem('impersonateToken');

  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      ...(token || impersonateToken ? { Authorization: `Bearer ${impersonateToken || token}` } : {}),
    },
    body: formData,
  });

  // A proxy error page (502...) is not JSON; degrade to a plain HTTP error
  // instead of leaking a SyntaxError to the caller.
  const responseData = await res.json().catch(() => null);

  if (!res.ok || responseData === null) {
    const error = new Error(`HTTP error! status: ${res.status}`);
    (error as any).response = responseData;
    (error as any).status = res.status;
    throw error;
  }

  return responseData as TalanImportPreview;
};

export const confirmTalanImport = async (
  importId: string,
  quotaMode: TalanQuotaMode,
  quotaTemplateName?: string,
  valueColumn?: string,
) => {
  const { response } = await api<TalanConfirmResponse>(`integrations/talan/imports/${importId}/confirm`, {
    method: 'POST',
    body: JSON.stringify({
      quotaMode,
      ...(quotaTemplateName ? { quotaTemplateName } : {}),
      ...(valueColumn ? { valueColumn } : {}),
    }),
  });
  return response;
};

export const getTalanImports = async () => {
  const { response } = await api<{ data: TalanImport[] }>(`integrations/talan/imports`);
  return response.data;
};
