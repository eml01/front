import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';

export type V4ContractTemplateType = 'html' | 'upload' | 'zoned';

export type V4ContractTemplate = {
  id: string;
  creator: {
    id: string;
    fullName: string;
  };
  createdAt: string;
  directory: string | null;
  fields: {
    daysOffYear: number | null;
    daysWeek: number | null;
    hoursWeek: number | null;
    maxHoursDay: number | null;
    salaryAmountGross: number | null;
    salaryPeriod: number | null;
    signatureId: string;
    workingTimePlan: string | null;
  };
  file: string | null;
  fileName: string | null;
  html: string | null;
  name: string;
  documentFileId: string;
  type: V4ContractTemplateType;
  variables: V4ContractTemplateVariable[];
  images: string[];
  zones?: V4DocumentZone[];
};

export type V4ContractTemplateVariable = {
  top: number;
  right: number;
  width: number;
  height: number;
  type: string;
  align: 'left' | 'center' | 'right';
  page: number;
};

type V4ManageContractTemplateBasePayload = {
  name: string;
  //directory: string;
  fields: {
    signatureId: number;
    hoursWeek: number;
    daysWeek: number;
    maxHoursDay: number;
    daysOffYear: number;
    salaryAmount: number;
    salaryPeriod: number;
    workingTimePlan?: string;
  };
};

export type V4ManageContractTemplatePayload =
  | (V4ManageContractTemplateBasePayload & {
      type: 'html';
      html: string;
    })
  | (V4ManageContractTemplateBasePayload & {
      type: 'upload';
      file: string;
      variables: V4ContractTemplateVariable[];
    })
  | {
      name: string;
      type: 'zoned';
      file: string;
      fields: V4ContractTemplate['fields'];
      zones: V4DocumentZone[];
    };
