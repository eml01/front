export type EbloxOption = {
  id: string;
  label: string;
};

export type EbloxDepartmentSettings = {
  departmentId: string;
  name: string;
  groupNumber: string | null;
  department: string | null;
};

export type EbloxContractDefaults = {
  contractType: string | null;
  taxRegime: string | null;
  taxReductionReason: string | null;
  socialSecurityRegime: string | null;
  socialSecurityReductionReason: string | null;
  workSchemeCode: string | null;
  workScheduleNumber: string | null;
  employmentContract: string | null;
  departureReason: string | null;
  departureReasonUnderTwoMonths: string | null;
  groupNumber: string | null;
  groupNumberUnder18: string | null;
  salaryLevel: string | null;
  jointCommittee302Category: string | null;
  quickCategory: string | null;
  employmentEndReason: string | null;
  agreementType: string | null;
  companyFunctionNumber: string | null;
};

export type EbloxSettingsMeta = {
  contractTypes: EbloxOption[];
  taxRegimes: EbloxOption[];
  taxReductionReasons: EbloxOption[];
  socialSecurityRegimes: EbloxOption[];
  socialSecurityReductionReasons: EbloxOption[];
  workSchemeCodes: EbloxOption[];
  departureReasons: EbloxOption[];
  employmentContracts: EbloxOption[];
};

export type V4EbloxSettings = {
  company: string | null;
  departments: EbloxDepartmentSettings[];
  flexi: EbloxContractDefaults;
  student: EbloxContractDefaults;
  meta: EbloxSettingsMeta;
  contractExportEnabled?: boolean;
};

export type EbloxContractsExportResponse = {
  from: string;
  until: string;
};

export type UpdateEbloxDepartmentPayload = {
  departmentId: number;
  groupNumber: string | null;
  department: string | null;
};

export type UpdateEbloxSettingsPayload = {
  departments: UpdateEbloxDepartmentPayload[];
};
