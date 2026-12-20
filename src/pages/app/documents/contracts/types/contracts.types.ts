import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';

export type V4Contract = {
  id: string;
  type: V4ContractContentType;
  userRecordId: string;
  signatureId: string;
  templateId: string;
  documentFileId: string;
  html: string;
  file: number;
  directory: string;
  fileName: string;
  fullName: string;
  start: string;
  end: string | null;
  variables: V4ContractVariable[];
  used_fields: [];
  hoursWeek: number;
  daysWeek: number;
  maxHoursDay: number;
  daysOffYear: number;
  salaryAmountGross: number;
  salaryPeriod: number;
  sentAt: string | null;
  signedAt: string | null;
  renewTimes: number;
  renewPeriod: V4ContractRenewPeriod;
  renewedFromId: string | null;
  dimonaWorkerType: string | null;
  dimonaPlannedHours: string | null;
  createdAt: string;
  createdBy: string;
  creator: {
    id: string;
    fullName: string;
  };
  hireDate?: string;
  seniority?: string;
  careerStartDate?: string;
  standardHoursPerWeek?: number;
  schedule?: string;
  pdfUrl: string | null;
  autorenew: boolean;
  workingTimePlan: V4ContractWorkingTimePlan;
  images: string[];
  /** Zones placed directly on a one-shot zoned contract */
  zones?: V4DocumentZone[];
  renewOption?: V4ContractRenewOption;
};

export type V4ContractFilter = 'all' | 'active' | 'active' | 'inactive' | 'signed' | 'unsigned';

export type V4ContractWorkingTimePlan = 'FULL' | 'PART';

export type V4ContractContentType = 'html' | 'upload' | 'zoned';

export type V4ContractRenewPeriod =
  | 'same_days'
  | 'daily'
  | 'weekly'
  | 'bi_weekly'
  | 'monthly'
  | 'bi-monthly'
  | 'quarterly'
  | 'semester'
  | 'yearly';

export type V4ContractRenewOption =
  | 'full_week'
  | 'same_days'
  | 'same_dates'
  | 'full_month'
  | 'full_quarter'
  | 'full_year';

export type V4ContractVariable = {
  top: number;
  right: number;
  width: number;
  height: number;
  type: string;
  align: 'left' | 'center' | 'right';
};

type V4ManageContractBasePayload = {
  type: V4ContractContentType;
  userRecordId?: string;
  signatureId: string;
  templateId?: string;
  start: string;
  end?: string;
  hoursWeek: number;
  daysWeek: number;
  maxHoursDay: number;
  daysOffYear: number;
  salaryAmountGross: number;
  salaryPeriod: number;
  renewal: {
    period: V4ContractRenewPeriod;
    option: V4ContractRenewOption;
  } | null;
  dimonaWorkerType?: string;
  dimonaPlannedHours?: number;
  placeOfWork?: string;
  hireDate?: string;
  seniority?: string;
  careerStartDate?: string;
  standardHoursPerWeek?: number;
  schedule?: string;
  workingTimePlan?: string;
};

export type V4ManageContractPayload =
  | (V4ManageContractBasePayload & {
      type: 'html';
      html: string;
    })
  | (V4ManageContractBasePayload & {
      type: 'upload';
      file: string;
    })
  | (V4ManageContractBasePayload & {
      // template-based: zones resolved through templateId at render time;
      // one-shot: the contract carries its own zones array
      type: 'zoned';
      file: string;
      zones?: V4DocumentZone[];
    });

export type V4ContractField = {
  description: string;
  key: string;
  label: string;
  required: boolean;
  type: 'date' | 'float' | 'prismaSchedule';
  options?: V4ContractFieldOption[];
};

export type V4ContractFieldOption = {
  label: string;
  value: string;
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  saturday: number;
  sunday: number;
};
