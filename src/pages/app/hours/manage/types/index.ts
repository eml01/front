import { IDepartment } from '@/types/department.model';
import { IScheduleDay } from '@/types/schedule-day.model';
import { IShift } from '@/types/shift.model';
import { IUser } from '@/types/user.model';

export type V4TurnoverTemplateResponse = {
  created_at: string;
  section_id: string;
  deleted_at: string | null;
  department_id: string;
  end_date: string | null;
  id: string;
  is_default: boolean;
  name: string;
  start_date: string | null;
  updated_at: string;
  details?: {
    id: string;
    day_in_week: string;
    hour: string;
    value: number;
  }[];
};

export type V4ScheduleTurnoverResponse = {
  turnoverQuotaTemplateId: number;
  turnoverQuotaTemplateName: string;
  forDate: string;
  isDefault: boolean;
  details: {
    hour: number;
    value: number;
  }[];
}[];

export type V4DailyTurnoverResponse = {
  lastYear: {
    [key: string]: { value: number; aiPrediction: boolean };
  };
  provisional: {
    [key: string]: { value: number; aiPrediction: boolean };
  };
  real: {
    [key: string]: { value: number; aiPrediction: boolean };
  };
  calculated: {
    [key: string]: { value: number; aiPrediction: boolean };
  };
};

export type UpdateScheduleTemplatePayload = {
  sectionId?: string;
  days: {
    date: string;
    turnoverQuotaTemplateId: string;
  }[];
};

export type UpdateDailyTurnoverPayload = {
  date: string; // YYYY-MM-DD
  real?: number;
  provisional?: number;
  sectionId?: string;
};

export type V4CommentResponse = {
  id: string;
  date: string; // YYYY-MM-DD
  comment: string;
  sectionId: string;
  isPublic: boolean;
};

export type V4WeatherResponse = {
  date: string; // ISO
  minimumTemperature: number;
  maximumTemperature: number;
  main: string;
  description: string;
  icon: string;
};

export type V4BirthdayResponse = {
  employee: {
    id: string;
    fullName: string;
    birthday: string; // YYYY-MM-DD
    avatarUrl: string | null;
    initials: string;
    birthdayAge: string;
  };
};

export type UpdateScheduleCommentPayload = {
  sectionId: string | null;
  comment?: string;
  date?: string; // 'YYYY-MM-DD'
  isPublic?: boolean;
};

export type CreateScheduleCommentPayload = {
  sectionId: string | null;
  comment: string;
  date: string; // 'YYYY-MM-DD'
  isPublic: boolean;
};

export type DeleteScheduleTemplatePayload = {
  sectionId?: string;
  days: {
    date: string;
  }[];
};

export type UnpublishShiftsPayload = {
  shiftIds: string[];
};

export type V3ScheduleResponse = {
  cycleNumber: number | null;
  totalBudget: number | null;
  scheduleModel: boolean;
  clockin: [];
  days: IScheduleDay[];
  departments: IDepartment[];
  shifts: IShift[];
  users: IUser[];
};

export type ValidateShiftsPayload = {
  shifts: {
    id: string;
    validated: boolean;
  }[];
};

export type V4ScheduleDimonas = {
  id: string;
  accountId: string;
  resourceMainId: string;
  startDate: string;
  endDate: string;
  dimonaPeriodId: string;
};

export type V4TagsByShiftIdResponse = Record<
  string,
  {
    id: string;
    label: string;
    color: string;
  }[]
>;

export type UpdateProContractSyncStatus = 'pending' | 'synced' | 'failed';

export type UpdateProSyncFailureReason =
  | 'employee_not_linked'
  | 'cost_center_missing'
  | 'function_missing'
  | 'shift_in_past'
  | 'rejected'
  | 'unavailable'
  | 'auth_failed'
  | 'unknown';

export type UpdateProSyncError = Error & {
  status?: number;
  response?: { message?: string; errors?: Record<string, string[] | string> };
};

export type V4UpdateProShiftsResponse = {
  shiftId: string;
  updateProContractId: string | null;
  contractDateIds: (string | number)[] | null;
  syncStatus: UpdateProContractSyncStatus | null;
  lastError: string | null;
  failureReason?: UpdateProSyncFailureReason | null;
  syncedAt: string | null;
  syncAttempts: number;
  lastAttemptAt: string | null;
};
