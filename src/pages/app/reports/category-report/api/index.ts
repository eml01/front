import api from '@/api';
import { CategoryReportParams, ICategoryReport, ICategoryReportRecalculation } from '../types';

/**
 * Drops the filters the user left empty so the API keeps its defaults instead
 * of receiving `null` strings it would have to interpret.
 */
const toQuery = (params: CategoryReportParams): string => {
  const query = new URLSearchParams();

  query.append('start', `${params.start}`);
  query.append('end', `${params.end}`);
  query.append('source', params.source);

  if (params.includeWithoutWork) {
    query.append('includeWithoutWork', '1');
  }
  if (params.sectionId) {
    query.append('sectionId', params.sectionId);
  }
  if (params.userCategoryId) {
    query.append('userCategoryId', params.userCategoryId);
  }
  if (params.userRecordId) {
    query.append('userRecordId', params.userRecordId);
  }

  return query.toString();
};

export const getCategoryReport = async (params: CategoryReportParams): Promise<ICategoryReport> => {
  const { response } = await api<ICategoryReport>(`reports/category-report?${toQuery(params)}`);

  return response;
};

export const exportCategoryReport = async (params: CategoryReportParams) => {
  return await api<Blob>(`reports/category-report/export?${toQuery(params)}`, {
    method: 'POST',
    responseType: 'blob',
  });
};

export const recalculateCategoryReport = async (params: CategoryReportParams): Promise<ICategoryReportRecalculation> => {
  const { response } = await api<ICategoryReportRecalculation>(`reports/category-report/recalculate?${toQuery(params)}`, {
    method: 'POST',
  });

  return response;
};

export const getCategoryReportRecalculation = async (batchId: string): Promise<ICategoryReportRecalculation> => {
  const { response } = await api<ICategoryReportRecalculation>(
    `reports/category-report/recalculate/status?batchId=${batchId}`,
  );

  return response;
};
