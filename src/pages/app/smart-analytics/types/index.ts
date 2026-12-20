export type DataFormat = 'table' | 'graph';
export type AccountLevel = 'section' | 'department' | 'account';
export type DateLevel = 'date' | 'week' | 'month' | 'year';
export type Tab =
  | 'planned-vs-clocking'
  | 'sales-forecast-vs-actual-sales'
  | 'employee-costs'
  | 'labour-cost-mix'
  | 'productivity'
  | 'planning-adherence'
  | 'planning-operations'
  | 'clocking-operations'
  | 'clocking-statistics'
  | 'mobile-app-activity'
  | 'hr';

export type WidgetType = {
  value: string;
  label: string;
  description: string;
  tooltipTitle?: string;
  evolution?: number;
  evolutionColor?: 'red' | 'green';
  evolutionDirection?: 'up' | 'down';
  previousValueLabel?: string;
};

export type DataType = {
  loading: boolean;
  widgets: WidgetType[];
  tableData: any;
  graphData: any;
  // Si present, override la liste des sous-items du SideMenu (sinon
  // celle-ci est derivee des colonnes du tableau).
  graphFieldOptions?: { label: string; value: string; tooltip?: string }[];
};

export type V4AccountsForUser = {
  id: string;
  company: string;
  departments: {
    id: string;
    company: string;
    shortcode: string;
    sections: {
      id: string;
      name: string;
      color: string;
    }[];
  }[];
}[];

export type V4SmartAnalyticsResponse<T> = ({
  accounts: ({
    departments: ({
      sections: T[];
    } & T)[];
  } & T)[];
} & T)[];

export type V4ClockingStatisticsResponse = V4SmartAnalyticsResponse<V4ClockingStatisticsData>;
export type V4ClockingStatisticsData = {
  period: string;
  numberOfClockings: number;
  numberOfClockingsWithShift: number;
  averageDurationMinutes: number;
  averageDurationDifferenceMinutes: number;
  tabletClockings: number;
  appClockings: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4PlannedVsClockingResponse = V4SmartAnalyticsResponse<V4PlannedVsClockingData>;
export type V4PlannedVsClockingData = {
  period: string;
  plannedHours: number;
  clockingHours: number;
  differencePercentage: number;
  labourCost: number;
  labourPercentage: number;
  overtimeHours: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4SalesForecastVsActualSalesResponse = V4SmartAnalyticsResponse<V4SalesForecastVsActualSalesData>;
export type V4SalesForecastVsActualSalesData = {
  period: string;
  realTurnover: number;
  forecastedTurnover: number;
  devianceValue: number;
  deviancePercentage: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4EmployeeCostResponse = V4SmartAnalyticsResponse<V4EmployeeCostData>;
export type V4EmployeeCostData = {
  period: string;
  totalHoursPlanned: number;
  totalHoursClocked: number;
  devianceHours: number;
  realHours: number;
  totalSalaryCost: number;
  averageSalaryCost: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4PlanningOperationsResponse = V4SmartAnalyticsResponse<V4PlanningOperationsData>;
export type V4PlanningOperationsData = {
  period: string;
  numberOfShifts: number;
  numberOfUpdates: number;
  numberOfDeletes: number;
  averageUpdatesNumber: number;
  averageUpdatesPercentage: number;
  plannedHours: number;
  targetHours: number;
  overbookingHours: number;
  overbookingPercentage: number;
  freeShiftsPosted: number | null;
  freeShiftsFilled: number | null;
  freeShiftsNotFilled: number | null;
  freeShiftAverageFillDelayHours: number | null;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4ClockingOperationsResponse = V4SmartAnalyticsResponse<V4ClockingOperationsData>;
export type V4ClockingOperationsData = {
  period: string;
  numberOfClockings: number;
  manualUpdates: number;
  freeClockings: number;
  freeClockingsPercentage: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4MobileAppActivityResponse = V4SmartAnalyticsResponse<V4MobileAppActivityData>;
export type V4MobileAppActivityData = {
  period: string;
  totalAppInstalled: number;
  percentageAppInstalled: number;
  numberOfLogins: number;
  totalAndroidUsers: number;
  totalIosUsers: number;
  totalUnavailabilitiesCreated: number;
  totalClockIns: number;
  totalClockOuts: number;
  totalVisits: number;
  totalFreeShiftsBooked: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4HrResponse = V4SmartAnalyticsResponse<V4HrData>;
export type V4HrData = {
  period: string;
  totalHeadCount: number;
  totalUsedHeadCount: number;
  newEmployeeCount: number;
  employeeDisabledCount: number;
  employeeTurnoverPercentage: number;
  employeeAverageTimeInCompanyDays: number;
  employeeAverageAge: number;
  totalContractsCreatedCount: number;
  averageTimeContractsSignedDays: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4ProductivityResponse = V4SmartAnalyticsResponse<V4ProductivityData>;
export type V4ProductivityData = {
  period: string;
  totalTurnover: number;
  realHours: number;
  totalSalaryCost: number;
  averageSalaryCost: number;
  averageCostRatioPercentage: number;
  productivity: number;
  /** Contrefactuelle : ce que la periode aurait coute sans aucun pointage. */
  plannedHours: number;
  plannedSalaryCost: number;
  plannedCostRatioPercentage: number;
  costRatioGapPercentage: number;
  salaryCostGap: number;
  hoursGap: number;
  shiftsCount: number;
  clockedShiftsCount: number;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4LabourCostMixResponse = V4SmartAnalyticsResponse<V4LabourCostMixData>;
export type V4LabourCostMixData = {
  period: string;
  employeeTypeLabel: string;
  labourCost: number;
  mix: number | null;
  employeeTypes: {
    period: string;
    employeeType: string;
    employeeTypeLabel: string;
    labourCost: number;
    mix: number;
    accountId: string | null;
    departmentId: string | null;
    sectionId: string | null;
  }[];
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};

export type V4PlanningAdherenceResponse = V4SmartAnalyticsResponse<V4PlanningAdherenceData>;
export type V4PlanningAdherenceData = {
  period: string;
  numberOfShifts: number;
  numberOfModifications: number;
  accuracyPercentage: number;
  numberOfSwaps: number;
  numberOfChangeRequests: number;
  averageModificationDelayHours: number | null;
  modificationsUnder24h: number | null;
  modifications24To48h: number | null;
  modificationsOver72h: number | null;
  accountId: string | null;
  departmentId: string | null;
  sectionId: string | null;
};
