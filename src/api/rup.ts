import apiV3 from './v3';

export interface IRupColumn {
  id?: number;
  field_id?: number | null;
  field_source: 'profile' | 'contract' | 'computed' | 'custom_field';
  field_key: string;
  display_label: string;
  position: number;
}

export interface IRupHistoryItem {
  id: number;
  export_date: string;
  employees_count: number;
  filename: string;
  exported_by_name: string;
  exported_by_email: string;
  cdn_url: string;
}

export interface IRupHistoryResponse {
  success: boolean;
  data: IRupHistoryItem[];
}

/**
 * Export the RUP (Registre Unique du Personnel) as Excel file
 */
export const exportRup = async (
  departmentId: string | number,
  userCategoryIds?: string[],
): Promise<Blob> => {
  const response = await apiV3<Blob>(`v3/rup/export?department_id=${departmentId}`, {
    method: 'POST',
    responseType: 'blob',
    body: userCategoryIds && userCategoryIds.length ? JSON.stringify({ userCategoryIds }) : undefined,
    headers: {
      Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
  });

  return response.response;
};

/**
 * Get the history of RUP exports
 */
export const getRupHistory = async (departmentId: string | number): Promise<IRupHistoryItem[]> => {
  const response = await apiV3<IRupHistoryResponse>(`v3/rup/history?department_id=${departmentId}`, {
    method: 'GET',
  });

  return response.response.data;
};

/**
 * Delete a RUP setting (soft delete)
 */
export const deleteRupSetting = async (
  id: number,
  departmentId: string | number,
): Promise<void> => {
  await apiV3(`v3/rup/settings/${id}?department_id=${departmentId}`, {
    method: 'DELETE',
  });
};
