import { IUserBonus } from '../bonuses/bonus.model';

export interface IPaySheet {
  export: string | null;
  export_at: string | null;
  start: {
    period: string;
    actual: string;
  };
  end: {
    period: string;
    actual: string;
  };
  report: IPaySheetRow[];
}

export interface IPaySheetAbsence {
  start: {
    period: string;
    actual: string;
  };
  end: {
    period: string;
    actual: string;
  };
  report: IPaySheetAbsenceRow[];
}

export interface IPaySheetRow {
  extra_hours_10: number;
  extra_hours_25: number;
  hours_month: number;
  id: number;
  missing_hours: number;
  record_id: string;
  name: string;
  night_early: number;
  night_late: number;
  normal_hours: number;
  overtime_25: number;
  overtime_50: number;
  overtime_holidays: number;
  overtime_may: number;
  worked_time: number;
  contract_hours: number;
  contract_hours_week: number;
}

export interface IPaySheetAbsenceRow {
  first_name: string;
  justified: number;
  last_name: string;
  name: string;
  other_days: number;
  other_hours: number;
  paid_holiday: number;
  public_holiday: number;
  rcr: number;
  record_id: number;
  rtt: number;
  sick_leave: number;
  suspension: number;
  unjustified: number;
  unpaid_holiday: number;
}

export interface IPaySheetBonusesRow {
  record_id: string;
  name: string;
  bonuses: IUserBonus[];
}
