import api from '@/api';
import { IHrSheet } from '@/types/reports/timesheets/sheet.model';
import {
  TimesheetDetailParams,
  TimesheetExcelExportParams,
  TimesheetHistoryEntry,
  TimesheetMassValidatePayload,
  TimesheetValidatePayload,
} from '../types';

export const getTimesheetDetail = async (profileRecordId: string, params: TimesheetDetailParams) => {
  const queryParams = new URLSearchParams();
  queryParams.append('month', params.month);
  if (params.periodType) queryParams.append('periodType', params.periodType);
  if (params.week) queryParams.append('week', params.week);
  if (params.viewMode) queryParams.append('viewMode', params.viewMode);
  // ?engine=v1 forces the legacy V1 output (V2 is the default engine).
  if (params.engine) queryParams.append('engine', params.engine);

  // Forward `?shadow=false` from the page URL to the API so QA/CX can
  // preview the V2 evaluator output on a buggy V1 case (e.g. WAER WATERS
  // BUG-4289). Default behaviour is unchanged: V1 drives the response.
  // See app/Shyfter/Hr/RulesV2/SHADOW_MODE.md on the V4 backend.
  if (typeof window !== 'undefined') {
    const shadowParam = new URLSearchParams(window.location.search).get('shadow');
    if (shadowParam !== null) {
      queryParams.append('shadow', shadowParam);
    }
  }

  const { response } = await api<IHrSheet>(`timesheets/${profileRecordId}/period?${queryParams.toString()}`);

  return response;
};

/** Cellules modifiees a la main sur la periode, avec leur dernier auteur. */
export const getTimesheetHistory = async (
  profileRecordId: string,
  params: { month: string; periodType?: TimesheetDetailParams['periodType'] },
) => {
  const queryParams = new URLSearchParams();
  queryParams.append('month', params.month);
  if (params.periodType) queryParams.append('periodType', params.periodType);

  const { response } = await api<TimesheetHistoryEntry[]>(
    `timesheets/${profileRecordId}/history?${queryParams.toString()}`,
  );

  return response;
};

/**
 * Le fichier est genere cote serveur (une feuille par collaborateur) : sans
 * recordId c'est tout le departement pour le mois.
 */
export const downloadTimesheetExcel = async (params: TimesheetExcelExportParams) => {
  const queryParams = new URLSearchParams();
  queryParams.append('month', params.month);
  if (params.periodType) queryParams.append('periodType', params.periodType);
  if (params.viewMode) queryParams.append('viewMode', params.viewMode);
  if (params.recordId) queryParams.append('recordId', params.recordId);

  const { response, headers } = await api<Blob>(`timesheets/export/excel?${queryParams.toString()}`, {
    responseType: 'blob',
  });

  // Le nom du fichier vient du serveur : il sait s'il exporte une fiche ou le mois.
  const disposition = headers.get('content-disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const filename = match ? decodeURIComponent(match[1]) : `timesheets-${params.month}.xlsx`;

  return { blob: response, filename };
};

export const validateTimesheet = async (recordId: string, payload: TimesheetValidatePayload) => {
  const { response } = await api<{ message: string }>(`timesheets/${recordId}/validate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const invalidateTimesheet = async (recordId: string, payload: TimesheetValidatePayload) => {
  const { response } = await api<{ message: string }>(`timesheets/${recordId}/invalidate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const massValidateTimesheets = async (payload: TimesheetMassValidatePayload) => {
  const { response } = await api<{ message: string }>('timesheets/mass-validate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const massInvalidateTimesheets = async (payload: TimesheetMassValidatePayload) => {
  const { response } = await api<{ message: string }>('timesheets/mass-invalidate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};
