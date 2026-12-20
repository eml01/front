export type OfficialAbsence = {
  code: string;
  unit: string;
  custom: boolean;
  name?: string;
};

export type Dayoff = {
  id: number;
  code: string;
  name: string;
  counter_type: string;
};

export type UserCounter = {
  BE_ABSENCE_INJUSTIFIEE: number;
  BE_ABSENCE_JUSTIFIEE: number;
  BE_CP_LEGAL: number;
  BE_ENFANT_MALADE: number;
  BE_EXTRA_LEGAL: number;
  BE_FERIES: number;
  BE_FERIES_WORKED: number;
  BE_HEURES_HORS_PLANNING: number;
  BE_HS_BRUTES: number;
  BE_HS_RECUPERABLES: number;
  BE_HS_RECUPEREES: number;
  BE_MALADIE: number;
  BE_OTHER: number;
  BE_PETIT_CHOMAGE: number;
  BE_RECUPERATION: number;
  BE_RTT: number;
  BE_SANS_SOLDE: number;
};

export type UserDayoffs = {
  [key: string]: number;
};

export type LeaveReportUser = {
  record_id: number;
  firstname: string;
  lastname: string;
  user_type: string;
  counters: UserCounter;
  pool?: Record<string, number | null>;
  dayoffs: UserDayoffs;
  total: number;
};

export type AllAbsenceStats = {
  base?: 'HOURS' | 'DAYS';
  types: {
    official_absences: OfficialAbsence[];
    dayoffs: Dayoff[];
  };
  users: LeaveReportUser[];
  period: {
    start: string;
    end: string;
  };
};
