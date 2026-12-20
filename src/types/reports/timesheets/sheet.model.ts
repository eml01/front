import { IHrSheetCode } from './code.model';
import { IHrRuleType } from './rule-type.model';

export interface IHrSheet {
  CLOCKIN: IHrSheetClocking;
  CODES: IHrSheetCode[];
  DAYOFF: IHrSheetDayoff;
  MODIFIED: IHrSheetModified;
  ORIGIN: IHrSheetOrigin;
  PARAMS: IHrSheetParams;
  PLANNED: IHrSheetPlanned;
  RULES: IHrSheetRules;
  TIMESHEETS: IHrSheetTimesheets;
  /** Ce que la fiche ne montre pas d'elle-meme : pointages laisses ouverts, et
   *  journees de la semaine a cheval qui vivent sur la fiche du mois voisin. */
  WARNINGS?: {
    UNCLOSED_CLOCKINGS?: {
      id: number;
      departmentId: number;
      start: string;
      startDate?: string;
      startTime?: string;
    }[];
    OUTSIDE_MONTH?: { before: string[]; after: string[] };
  };
  /** Which rule engine produced RULES. Set by the V4 timesheet endpoint:
   *  'v2' = HR Rules V2 live, 'v1' = legacy V1 (V2 in shadow mode),
   *  'v1-fallback' = V2 crashed and V1 took over. Absent on the legacy
   *  V3 endpoint, which only knows V1. */
  _engine?: 'v1' | 'v2' | 'v1-fallback';
  _v2_error?: string;
  user: {
    name: string;
    recordId: number;
  };
}

export interface IHrSheetDayoff {
  [key: string]: IHrSheetCell;
}

export interface IHrSheetClocking {
  [key: string]: IHrSheetCell;
}

export interface IHrSheetOrigin {
  [key: string]: {
    absence: boolean | null;
    day_week: boolean | null;
    end: string | null;
    endDate: string | null;
    endTime: string | null;
    hours_day: number | null;
    hours_week: number | null;
    hrCode: string | null;
    hr_code_special: string | null;
    hr_partner: string | null;
    pause_paid: string | null;
    pause_unpaid: string | null;
    public_holiday: number | null;
    regime: string | null;
    shiftId: string | null;
    shiftType: string | null;
    sick: string | null;
    start: string | null;
    startDate: string | null;
    startTime: string | null;
    status: string | null;
    value: number;
    worktime: string | null;
    worktimeDefaultCode: string | null;
  }[];
}

export interface IHrSheetPlanned {
  [key: string]: IHrSheetCell;
}

export interface IHrSheetRules {
  PLANNED: {
    [key: string]: {
      value: number;
      type: IHrRuleType;
    };
  };
  CLOCKIN: {
    [key: string]: {
      value: number;
      type: IHrRuleType;
    };
  };
}

export interface IHrSheetModified {
  [key: string]: {
    [key: string]: {
      value: number;
    };
  };
}

export interface IHrSheetTimesheets {
  [key: string]: {
    [key: string]: {
      value: number;
      unit?: 'hours' | 'quantity';
      negative?: boolean;
    };
  };
}

export interface IHrSheetParams {
  fullmonth: boolean;
  hours_day: number | null;
  range: {
    start: number;
    end: number;
    type: 'CLOCKING' | 'PLANNED';
  };
  regime: null;
  status: string | null;
  validated: boolean | string;
  /** Quand la fiche a ete validee, et par qui : la liste le dit aussi, pas seulement la fiche. */
  validatedAt?: string | null;
  /** Nom du gestionnaire qui a validé. Absent pour les validations d'avant juillet 2026. */
  validatedBy?: string | null;
  /**
   * Ce qui a bouge dans la periode depuis la validation. La comparaison porte sur le
   * contenu gele, pas sur des horodatages : null quand la fiche colle encore.
   */
  changedSinceValidation?: { days: number; dates: string[] } | null;
  type: 'SHIFT' | 'CLOCKING';
}

export interface IHrSheetCell {
  [key: string]:
    | string
    | {
        value: number;
        public_holiday: number;
      };
}
