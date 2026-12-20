import apiV3 from '@/api/v3';
import { IComplianceCheckParams, IComplianceDismissalItem, IComplianceLastScore, IComplianceReport } from '../types';

export const runComplianceCheck = async (params: IComplianceCheckParams): Promise<IComplianceReport> => {
  const { response } = await apiV3<IComplianceReport>('v3/compliance/check', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return response;
};

export const getComplianceLastScore = async (params: {
  startDate?: string;
  endDate?: string;
  sectionId?: number;
}): Promise<IComplianceLastScore | null> => {
  const query = new URLSearchParams();
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);
  if (params.sectionId !== undefined) query.set('sectionId', String(params.sectionId));
  const url = query.toString()
    ? `v3/compliance/last-score?${query.toString()}`
    : 'v3/compliance/last-score';
  const { response } = await apiV3<{ last_score: IComplianceLastScore | null }>(url);
  return response.last_score ?? null;
};

export const dismissAnomalies = async (items: IComplianceDismissalItem[]): Promise<{ dismissed: number }> => {
  const { response } = await apiV3<{ dismissed: number }>('v3/compliance/dismissals', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
  return response;
};

export const fixLegalPause = async (shiftId: number): Promise<{ created: boolean; added_minutes?: number }> => {
  const { response } = await apiV3<{ created: boolean; added_minutes?: number }>(
    'v3/compliance/fix/legal-pause',
    {
      method: 'POST',
      body: JSON.stringify({ shift_id: shiftId }),
    },
  );
  return response;
};

export const cancelDimona = async (id: number): Promise<unknown> => {
  // Backend auto-appends `departmentId` from sessionStorage. We rely on that
  // so the controller resolves account + scope the same way as other calls.
  const { response } = await apiV3<unknown>(`v3/dimona/${id}`, {
    method: 'DELETE',
  });
  return response;
};

export const patchClocking = async (
  id: number,
  payload: {
    start?: number;
    end?: number;
    pauses?: { start: number; end?: number }[];
    modifyComment?: string;
  },
): Promise<unknown> => {
  // Controller expects UNIX timestamps for `start`, `end` and inside each pause.
  // `update: true` triggers the change-log path; `modifyComment` is captured
  // into shyfts_clockin_control.payload as-is by the backend.
  const { response } = await apiV3<unknown>(`v3/clockings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ id, update: true, ...payload }),
  });
  return response;
};
