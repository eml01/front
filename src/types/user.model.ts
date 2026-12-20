import { ISkill } from '@/types/skill.model';
import { Constraint } from './constraint.model';
import { IField } from './field.model';
import { IScheduleClocking } from './schedule-clocking.model';
import { ISection } from './section.model';
import { IUserRole } from './user-role.model';
import { IUserStatus } from './user-status.model';
export interface IUserType {
  id?: string;
  color?: string | undefined;
  background?: string | undefined;
  name?: string;
}
export interface IUser {
  counter_dayoff?: string | null;
  hrDaysWeek?: number | null;
  hrHoursWeek?: number | null;
  active?: boolean | null;
  email?: string;
  mainId?: string | null;
  recordId?: string | null;
  firstname?: string;
  lastname?: string;
  role?: string | IUserRole;
  price?: number;
  priceBruto?: string | null;
  price_per_hour?: number | null;
  hourlyRate?: number;
  picture?: string;
  initials?: string;
  userType?: IUserType;
  skills?: ISkill[];
  sections?: ISection[];
  fields?: IField[];
  displayName?: string;
  package?: boolean;
  validNiss?: boolean;
  totalMinutes?: number;
  maxWeekMinutes?: number;
  /** Contractual days per week (profile_hr.hr_days_week), served next to maxWeekMinutes. */
  maxDaysWeek?: number | string | null;
  category?: IUserStatus;
  prior?: boolean;
  pinCode?: string;
  dimona?: boolean;
  pending?: boolean;
  dimonaQualify?: boolean;
  lastScheduleModel?: string;
  currentHoursWeek?: number;
  enable_dayoff_counter?: boolean;
  enable_extra_hours?: boolean;
  hr_max_hours_week?: string | number;
  hrMaxHoursWeek?: string | number;
  hrsheet_fullmonth?: boolean;
  salary?: string;
  start?: string;
  counter_dayoff_hours?: number;
  counter_dayoff_days?: number;
  ssaId?: string;
  norm?: 'strict' | 'smooth';
  hrPartner?: number;
  counters?: {
    default: ICounter[];
    extra: ICounter[];
    clocking?: {
      duration?: number;
      pause?: number;
      clockingTime?: number | [];
    };
  };
  stats?: {
    hoursInYear?: number;
    totalShifts?: number;
    totalAbsence?: number;
    totalAbsenceHours?: number;
    takenDayoff?: string;
    totalDayoffHours?: number;
    recoveryHours?: number;
    shiftsInTrimester?: number;
    hoursInTrimester?: number;
  };
  indicators?: {
    title: string;
    value: string;
  }[];
  enableAvailability?: boolean;
  niss?: string;
  deleted?: boolean;
  denied?: boolean;
  userCategory?: number;
  userCategoryName?: string;
  ay_sync: boolean;
  update_pro_sync: boolean;
  hrPartnerConnected: boolean;
  /** Outsource interim agencies that "manage" the worker (DaJobs, etc.). */
  managedAgencies?: {
    id: string;
    slug: string;
    label: string;
    /** 14 px icon, from the marketplace app. */
    logo: string | null;
    /** Wider logo, from the agency itself; shown where there is room. */
    logoUrl?: string | null;
  }[];
  clockings?: IScheduleClocking[];
  default_dimona_status?: string | null;
  assigned?: boolean;
  available?: boolean;
  workerType?: string;
  dimona_shyft_clocking_correction?: boolean;
  ranking?: number;
  show_counters?: boolean;
  /** Le reglage de la fiche, avant la question de savoir s'il y a des donnees. */
  count_extra_hours?: boolean;
  randstadTalentId?: string | null;
  randstad_sync?: boolean;
  randstadLocationIds?: string[];
  randstadPositionId?: string | null;
}

export interface IUserWithInfos extends IUser {
  maxTrimesterMinutes?: number;
  maxWeekMinutes?: number;
  totalTrimesterMinutes?: number;
  totalWeekMinutes?: number;
  constraints?: {
    available: boolean;
    message: (Constraint & { reason?: string })[] | null;
  };
  defaultHours?: number;
  ranking: number;
}

interface ICounter {
  label: string;
  shortcode: string;
  value: string;
  background: string;
  foreground: string;
  showShortCode: boolean;
}
