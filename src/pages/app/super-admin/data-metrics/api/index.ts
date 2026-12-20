import apiV3 from '@/api/v3';
import {
  V4ArpaResponse,
  V4ArrResponse,
  V4AverageSalePriceResponse,
  V4ChurnResponse,
  V4ClvResponse,
  V4CustomersResponse,
  V4FutureNewMrrAccountsResponse,
  V4FutureNewMrrResponse,
  V4MrrBreakdownActivitiesResponse,
  V4MrrBreakdownResponse,
  V4MrrForCountriesResponse,
  V4MrrResponse,
  V4MrrWithExcludedCountriesResponse,
  V4NetMrrChurnRateResponse,
  V4NewBusinessMrrResponse,
  V4NonRecurringResponse,
  V4TurnoverResponse,
} from '../types';

// ─── ChartMogul metrics (proxied via backend) ─────────────────────

export const getMrr = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4MrrResponse>(
    `v3/analytics/chartmogul/mrr?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getArr = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4ArrResponse[]>(
    `v3/analytics/chartmogul/arr?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getCustomers = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4CustomersResponse[]>(
    `v3/analytics/chartmogul/customers?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getChurn = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4ChurnResponse[]>(
    `v3/analytics/chartmogul/customerChurnRate?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getNetMrrChurnRate = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4NetMrrChurnRateResponse[]>(
    `v3/analytics/chartmogul/netMrrChurnRate?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getArpa = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4ArpaResponse>(
    `v3/analytics/chartmogul/arpa?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getAverageSalePrice = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4AverageSalePriceResponse>(
    `v3/analytics/chartmogul/averageSalePrice?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getMrrForCountries = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4MrrForCountriesResponse>(
    `v3/analytics/chartmogul/mrrForCountries?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getMrrWithExcludedCountries = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4MrrWithExcludedCountriesResponse>(
    `v3/analytics/chartmogul/mrrWithExcludedCountries?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getMrrBreakdown = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4MrrBreakdownResponse>(
    `v3/analytics/chartmogul/mrrBreakdown?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getMrrBreakdownActivities = async (
  startDate: string,
  endDate: string,
  type?: string,
  cursor?: string,
  perPage = 20,
) => {
  let url = `v3/analytics/chartmogul/mrrBreakdownActivities?startDate=${startDate}&endDate=${endDate}&perPage=${perPage}`;
  if (type) url += `&type=${type}`;
  if (cursor) url += `&cursor=${encodeURIComponent(cursor)}`;
  const { response } = await apiV3<V4MrrBreakdownActivitiesResponse>(url);
  return response;
};

// ─── ChartMogul metrics (additional) ─────────────────────────────

export const getNewBusinessMrr = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4NewBusinessMrrResponse[]>(
    `v3/analytics/chartmogul/newBusinessMrr?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getClv = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4ClvResponse[]>(
    `v3/analytics/chartmogul/ltv?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

// ─── Internal metrics (Shyfter API) ───────────────────────────────

export const getTurnover = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<V4TurnoverResponse>(
    `v3/analytics/financial/turnover?startDate=${startDate}&endDate=${endDate}`,
  );
  return response;
};

export const getNonRecurring = async (startDate: string, endDate: string) => {
  const { response } = await apiV3<{
    data: V4NonRecurringResponse[];
  }>(`v3/analytics/financial/nonRecurring?startDate=${startDate}&endDate=${endDate}`);
  return response.data;
};

export const getFutureNewMrr = async () => {
  const { response } = await apiV3<V4FutureNewMrrResponse>('v3/analytics/financial/futureNewMrr');
  return response;
};

export const getFutureNewMrrAccounts = async () => {
  const { response } = await apiV3<V4FutureNewMrrAccountsResponse>('v3/analytics/financial/futureNewMrr/accounts');
  return response;
};

// ─── MRR Breakdown export (internal API) ──────────────────────────

export const exportAllMrrBreakdown = async (): Promise<string> => {
  const { response } = await apiV3<{ url: string }>('v3/analytics/financial/mrrBreakdown/export-all');
  return response.url;
};
