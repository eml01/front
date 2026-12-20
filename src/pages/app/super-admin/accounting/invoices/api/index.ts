import apiV3 from '@/api/v3';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';

export type GetInvoicesParams = {
  start: string;
  end: string;
  q?: string;
  statuses?: string[];
  types?: string[];
  countries?: string[];
  peppol_failed?: boolean;
  unlinked?: boolean;
  sort_by?: 'invoice_id' | 'total' | 'date';
  sort_direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
};

export type GetInvoicesResponse = {
  data: IAccountingInvoice[];
  meta: {
    total: number;
    total_pages: number;
    current_page: number;
    per_page: number;
    total_amount: number;
  };
};

export const getInvoices = async (params: GetInvoicesParams) => {
  const queryParams = new URLSearchParams();

  queryParams.append('start', params.start);
  queryParams.append('end', params.end);

  if (params.q) queryParams.append('q', params.q);
  if (params.statuses && params.statuses.length > 0) {
    params.statuses.forEach((s) => queryParams.append('statuses[]', s));
  }
  if (params.types && params.types.length > 0) {
    params.types.forEach((t) => queryParams.append('types[]', t));
  }
  if (params.countries && params.countries.length > 0) {
    params.countries.forEach((c) => queryParams.append('countries[]', c));
  }
  if (params.peppol_failed !== undefined) {
    queryParams.append('peppol_failed', params.peppol_failed ? '1' : '0');
  }
  if (params.unlinked) queryParams.append('unlinked', '1');
  if (params.sort_by) queryParams.append('sort_by', params.sort_by);
  if (params.sort_direction) queryParams.append('sort_direction', params.sort_direction);
  if (params.page) queryParams.append('page', String(params.page));
  if (params.per_page) queryParams.append('per_page', String(params.per_page));

  if (typeof window !== 'undefined') {
    const qs = queryParams.toString();
    window.history.replaceState(null, '', `?${qs}`);
    localStorage.setItem('accounting.invoices.querystring', qs);
  }

  const { response } = await apiV3<GetInvoicesResponse>(
    `v3/super-admin/accounting/invoices?${queryParams.toString()}`,
  );
  return response;
};
