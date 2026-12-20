import apiV3 from '@/api/v3';
import { IAccountingCustomer } from '@/types/super-admin/accounting/index.model';

export type GetCustomersParams = {
  start: string;
  end: string;
  q?: string;
  countries?: string[];
  vat?: 'all' | 'validated' | 'not_validated';
  subscription?: 'all' | 'with' | 'without' | 'month' | 'year';
  paid?: 'all' | 'paid' | 'unpaid';
  payment_method?: 'sepa' | 'visa' | 'mastercard' | 'amex' | 'none';
  sort_by?: 'id' | 'last_run_date' | 'next_run_date' | 'total_invoiced' | 'total_unpaid';
  sort_direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
};

export type GetCustomersResponse = {
  data: IAccountingCustomer[];
  meta: {
    total: number;
    total_pages: number;
    current_page: number;
    per_page: number;
    total_unpaid_amount: number;
  };
};

export const getCustomers = async (params: GetCustomersParams) => {
  const queryParams = new URLSearchParams();

  queryParams.append('start', params.start);
  queryParams.append('end', params.end);

  if (params.q) queryParams.append('q', params.q);
  if (params.countries && params.countries.length > 0) {
    params.countries.forEach((c) => queryParams.append('countries[]', c));
  }
  if (params.vat && params.vat !== 'all') queryParams.append('vat', params.vat);
  if (params.subscription && params.subscription !== 'all') queryParams.append('subscription', params.subscription);
  if (params.paid && params.paid !== 'all') queryParams.append('paid', params.paid);
  if (params.payment_method) queryParams.append('payment_method', params.payment_method);
  if (params.sort_by) queryParams.append('sort_by', params.sort_by);
  if (params.sort_direction) queryParams.append('sort_direction', params.sort_direction);
  if (params.page) queryParams.append('page', String(params.page));
  if (params.per_page) queryParams.append('per_page', String(params.per_page));

  if (typeof window !== 'undefined') {
    const qs = queryParams.toString();
    window.history.replaceState(null, '', `?${qs}`);
    localStorage.setItem('accounting.customers.querystring', qs);
  }

  const { response } = await apiV3<GetCustomersResponse>(
    `v3/super-admin/accounting/customers?${queryParams.toString()}`,
  );
  return response;
};
