import apiV3 from '@/api/v3';
import { IAccount } from '@/types/account.model';

export type AccountsSortBy =
  | 'id'
  | 'accountName'
  | 'departmentName'
  | 'shortcode'
  | 'country'
  | 'lang'
  | 'subscribedate'
  | 'accountType'
  | 'paymentType'
  | 'users'
  | 'totalUsers'
  | 'previous30_15ApprovedShifts'
  | 'previous30_15Clockings'
  | 'previous15daysApprovedShifts'
  | 'previous15daysClockings'
  | 'previousWeekApprovedShifts'
  | 'previousWeekClockings'
  | 'nextWeekApprovedShifts'
  | 'nextWeekUnapprovedShifts'
  | 'diffWeekShifts'
  | 'diffWeekClockings';

export type GetAccountsParams = {
  q?: string;
  accountTypes?: string[];
  accountManagerId?: string;
  customerSuccessIds?: string[];
  hrPartnerId?: string;
  salesPartnerIds?: string[];
  sort_by?: AccountsSortBy;
  sort_direction?: 'asc' | 'desc';
  page: number;
  per_page: number;
};

export type GetAccountsResponse = {
  data: IAccount[];
  meta: {
    total: number;
    total_pages: number;
    current_page: number;
    per_page: number;
  };
};

export const ACCOUNTS_QUERYSTRING_KEY = 'super-admin.accounts.querystring';

export const getAccounts = async (params: GetAccountsParams): Promise<GetAccountsResponse> => {
  const qs = new URLSearchParams();

  if (params.q) qs.append('q', params.q);
  if (params.accountTypes && params.accountTypes.length > 0) {
    params.accountTypes.forEach((v) => qs.append('accountTypes[]', v));
  }
  if (params.accountManagerId) qs.append('accountManagerId', params.accountManagerId);
  if (params.customerSuccessIds && params.customerSuccessIds.length > 0) {
    params.customerSuccessIds.forEach((v) => qs.append('customerSuccessIds[]', v));
  }
  if (params.hrPartnerId) qs.append('hrPartnerId', params.hrPartnerId);
  if (params.salesPartnerIds && params.salesPartnerIds.length > 0) {
    params.salesPartnerIds.forEach((v) => qs.append('salesPartnerIds[]', v));
  }
  if (params.sort_by) qs.append('sort_by', params.sort_by);
  if (params.sort_direction) qs.append('sort_direction', params.sort_direction);
  qs.append('page', String(params.page));
  qs.append('per_page', String(params.per_page));

  if (typeof window !== 'undefined') {
    const qsStr = qs.toString();
    window.history.replaceState(null, '', `?${qsStr}`);
    localStorage.setItem(ACCOUNTS_QUERYSTRING_KEY, qsStr);
  }

  const { response } = await apiV3<GetAccountsResponse>(`v3/super-admin/accounts?${qs.toString()}`);
  return response;
};
