import { IAttribut } from './attribut.model';
import { IPackage } from './package.model';
import { ISection } from './section.model';
import { ISkill } from './skill.model';
import { ITask } from './task.model';
import { IUser } from './user.model';
import { V4Checklist } from '@/pages/app/settings/schedule/checklists/types';

export type RandstadShiftOrder = {
  status: string;
  workStatus: string | null;
  /** Present on the inline v3 shift payload; absent from the v4 order endpoint. */
  talentAcknowledged?: boolean | null;
  failureReason: string | null;
  errorMessage: string | null;
  failedAt: string | null;
  canRetry: boolean;
};

export interface IShift {
  id?: string;
  background?: string;
  start?: number;
  end?: number;
  optimistic?: boolean;
  timestamp?: number;
  userRecordId?: string | null;
  departmentId?: string;
  approved?: boolean;
  validated?: boolean;
  package?: IPackage;
  pause?: {
    paid?: number;
    unpaid?: number;
  };
  hide?: boolean;
  section?: ISection;
  tasks?: ITask[];
  skills?: ISkill[];
  skillsId?: string[];
  attributes?: IAttribut[];
  attibutresId?: string[];
  price?: number;
  hoursInMinute?: number;
  day?: boolean;
  night?: boolean;
  dimona?: boolean;
  dimonaQualify?: boolean;
  dimonaValid?: boolean;
  dimonaEligible?: boolean;
  dimonaSingleDay?: boolean;
  dimonaNbr?: boolean;
  checklistInstanceId?: string | null;
  hasContract?: boolean;
  existingContractId?: number;
  contractApproved?: number;
  contractSigned?: number;
  contractQualify?: boolean;
  dayoff?: {
    paid?: boolean;
    fullDay?: boolean;
    /** Null on absences created before the checkbox: nobody has ruled on them yet. */
    halfDay?: boolean | null;
    name?: string;
    shortCode?: string;
    dayOffType?: string;
    package?: {
      shortcode?: string;
    };
  };
  force?: boolean;
  selected?: boolean;
  resource?: {
    name?: string;
    id?: string;
  };
  worktime?: number;
  effectiveWorktime?: number;
  shiftPrice?: number;
  /** Taux horaire résolu pour CE shift (skill, contrat, catégorie). Plus fiable que user.hourlyRate. */
  hourlyRate?: number;
  startDate?: string;
  endDate?: string;
  user?: IUser;
  comment?: string;
  request?: boolean;
  recurring?: number;
  shyftType?: number;
  locked?: boolean;
  /** Le cadenas vient du verrou de periode de paie, pas de la validation manager. */
  payrollLocked?: boolean;
  /** La periode est verrouillee, meme si ce lecteur y est exempte. */
  payrollPeriodLocked?: boolean;
  count?: number;
  homeworking?: boolean;
  hr_code?: string;
  origin?: string;
  shift_block?: string;
  clocking?: {
    start?: number;
    end?: number;
    duration?: number;
    pause?: number;
    worktime?: number;
  }[];
  checklist: V4Checklist;
  randstadLocation?: string | null;
  randstadPositionId?: string | null;
  randstadOrder?: RandstadShiftOrder | null;
}
