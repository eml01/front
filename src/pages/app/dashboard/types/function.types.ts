import {
  V4ContractsUpForRenewalResponse,
  V4UserCategoriesCostResponse,
  V4SectionsCostResponse,
  V4PlannedHoursVsRealHoursResponse,
  V4NumberOfAbsencesPerDayResponse,
  V4ShiftsVerificationResponse,
  V4SicknessPerUserCategoryResponse,
  V4OpenAbsencesRequestResponse,
  V4ShiftsWithoutDimonaResponse,
  V4OpenShiftSwapRequestsResponse,
  V4ScheduledTodayResponse,
  V4ScheduledTomorrowResponse,
  V4UpcomingBirthdaysResponse,
  V4SicknessPercentagePerMonthResponse,
  V4UpcomingFreeShiftsResponse,
  V4ClockingsTodayResponse,
  V4ClockingsYesterdayResponse,
  V4UnsignedDocumentsContractsResponse,
  V4TurnoverResponse,
  V4CoversTrendResponse,
  V4DimonasWithoutShiftsResponse,
  V4UpcomingAbsencesResponse,
  ContractRenewalComponent,
  OpenAbsencesRequestComponent,
  ShiftsVerificationComponent,
  ShiftsWithoutDimonaComponent,
  OpenShiftSwapComponent,
  ScheduledShiftsComponent,
  UpcomingBirthdaysComponent,
  UpcomingFreeShiftsComponent,
  ClockingsComponent,
  UnsignedDocumentsContractsComponent,
  DimonasWithoutShiftsComponent,
  UpcomingAbsencesComponent,
} from './index';
import { Moment } from 'moment';
import { ColumnsType } from 'antd/es/table/interface';
import { IDepartment } from '@/types/department.model';
import type { ChartData } from 'chart.js';

// --------- TABLE DATA FUNCTIONS
export type GetContractRenewalFunction = (
  data: V4ContractsUpForRenewalResponse,
  onContractClick: (id: string) => void,
  onEmployeeClick: (id: string) => void,
  activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<ContractRenewalComponent>;
  data: ContractRenewalComponent[];
};

export type GetShiftsVerification = (
  data: V4ShiftsVerificationResponse,
  onDateClick: (date: string) => void,
) => {
  columns: ColumnsType<ShiftsVerificationComponent>;
  data: ShiftsVerificationComponent[];
};

export type GetOpenAbsencesRequest = (
    data: V4OpenAbsencesRequestResponse,
    onRequestClick: (id: string) => void,
    onEmployeeClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<OpenAbsencesRequestComponent>;
  data: OpenAbsencesRequestComponent[];
};

export type GetShiftsWithoutDimona = (
    data: V4ShiftsWithoutDimonaResponse,
    onDimonaClick: (id: string) => void,
    onEmployeeClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<ShiftsWithoutDimonaComponent>;
  data: ShiftsWithoutDimonaComponent[];
};

export type GetOpenShiftSwapRequests = (
    data: V4OpenShiftSwapRequestsResponse,
    onShiftSwapClick: (id: string) => void,
    onEmployeeClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<OpenShiftSwapComponent>;
  data: OpenShiftSwapComponent[];
};

export type GetScheduledShifts = (
    data: V4ScheduledTodayResponse | V4ScheduledTomorrowResponse,
    onShiftClick: (id: string) => void,
    onEmployeeClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<ScheduledShiftsComponent>;
  data: ScheduledShiftsComponent[];
};

export type GetUpcomingBirthdays = (
    data: V4UpcomingBirthdaysResponse,
    onEmployeeClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<UpcomingBirthdaysComponent>;
  data: UpcomingBirthdaysComponent[];
};

export type GetUpcomingFreeShifts = (
    data: V4UpcomingFreeShiftsResponse,
    onShiftClick: (date: string) => void,
) => {
  columns: ColumnsType<UpcomingFreeShiftsComponent>;
  data: UpcomingFreeShiftsComponent[];
};

export type GetClockings = (
    data: V4ClockingsTodayResponse | V4ClockingsYesterdayResponse,
    onEmployeeClick: (id: string) => void,
) => {
  columns: ColumnsType<ClockingsComponent>;
  data: ClockingsComponent[];
};

export type GetUnsignedDocumentsContracts = (
  data: V4UnsignedDocumentsContractsResponse,
  onDocumentClick: (id: string, type: string) => void,
  onEmployeeClick: (id: string) => void,
) => {
  columns: ColumnsType<UnsignedDocumentsContractsComponent>;
  data: UnsignedDocumentsContractsComponent[];
};

export type GetDimonasWithoutShifts = (
    data: V4DimonasWithoutShiftsResponse,
    onShiftClick: (id: string) => void,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<DimonasWithoutShiftsComponent>;
  data: DimonasWithoutShiftsComponent[];
};

export type GetUpcomingAbsences = (
    data: V4UpcomingAbsencesResponse,
    activeDepartment?: IDepartment,
) => {
  columns: ColumnsType<UpcomingAbsencesComponent>;
  data: UpcomingAbsencesComponent[];
};

// --------- CHART DATA FUNCTIONS
export type GetUserCategoryCostFunction = (
  data: V4UserCategoriesCostResponse,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'bar'>;

export type GetSectionsCostFunction = (
  data: V4SectionsCostResponse,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'bar'>;

export type GetPlannedHoursVsRealHours = (
  data: V4PlannedHoursVsRealHoursResponse,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'bar'>;

export type GetNumberOfAbsencesPerDay = (
  data: V4NumberOfAbsencesPerDayResponse,
  primaryColor: string,
) => ChartData<'bar'>;

export type GetSicknessPerUserCategory = (
  data: V4SicknessPerUserCategoryResponse,
  primaryColor: string,
) => ChartData<'bar'>;

export type GetSicknessPercentagePerMonth = (
  data: V4SicknessPercentagePerMonthResponse,
  primaryColor: string,
) => ChartData<'bar'>;

export type GetTurnover = (
  data: V4TurnoverResponse,
  startDate: Moment,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'bar'>;

export type GetCoversTrend = (
  data: V4CoversTrendResponse,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'line'>;

export type GetTurnoverTwin = (
  data: V4TurnoverResponse,
  startDate: Moment,
  primaryColor: string,
  secondaryColor: string,
) => ChartData<'line'>;
