import apiV3 from '@/api/v3';
import { IAccountingCreditNote } from '@/types/super-admin/accounting/index.model';

export type GetCreditNotesParams = {
  start: string;
  end: string;
  q?: string;
  statuses?: string[];
  sort_by?: 'credit_note_id' | 'total' | 'date' | 'created_at';
  sort_direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
};

export type GetCreditNotesResponse = {
  data: IAccountingCreditNote[];
  meta: {
    total: number;
    total_pages: number;
    current_page: number;
    per_page: number;
    total_amount: number;
  };
};

export const getCreditNotes = async (params: GetCreditNotesParams) => {
  const queryParams = new URLSearchParams();

  queryParams.append('start', params.start);
  queryParams.append('end', params.end);

  if (params.q) queryParams.append('q', params.q);
  if (params.statuses && params.statuses.length > 0) {
    params.statuses.forEach((s) => queryParams.append('statuses[]', s));
  }
  if (params.sort_by) queryParams.append('sort_by', params.sort_by);
  if (params.sort_direction) queryParams.append('sort_direction', params.sort_direction);
  if (params.page) queryParams.append('page', String(params.page));
  if (params.per_page) queryParams.append('per_page', String(params.per_page));

  if (typeof window !== 'undefined') {
    const qs = queryParams.toString();
    window.history.replaceState(null, '', `?${qs}`);
    localStorage.setItem('accounting.credit-notes.querystring', qs);
  }

  const { response } = await apiV3<GetCreditNotesResponse>(
    `v3/super-admin/accounting/credit-notes?${queryParams.toString()}`,
  );
  return response;
};
