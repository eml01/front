export type UpdateInsightSettingsPayload = {
  enableTurnover: boolean;
  importTurnoverVatExcluded?: boolean;
  importTurnoverStartTime?: string | null;
  importTurnoverEndTime?: string | null;
  dailyTurnoverInputNotificationEnabled?: boolean;
  productivityBySectionEnabled: boolean;
  useProductivityIndexEnabled: boolean;
  insightsType: 'ca' | 'table_reservations' | 'number_of_events';
  staffQuotaCalculationMethod: 'manual' | 'insights_based' | 'disabled';
  productivityCalculation: {
    method: 'HOURS_WORKED' | 'STAFF_COSTS';
    startValue: number;
    coefficient: number;
    provisionalEnabled: boolean;
  };
};

export type V4UpdateInsightSettingsResponse = {
  departmentId: string;
  dailyTurnoverInputNotificationEnabled: boolean;
  productivityBySectionEnabled: boolean;
  insightsType: string;
};
