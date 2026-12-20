import moment from 'moment/moment';

export type V4Profile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  phone: string;
  gender: string;
  iban: string;
  bic: string;
  birthDate: string;
  birthPlace: string;
  nationalNumber: string;
  nationality: string;
  languageId: string;
  employmentStartDate: string;
  paymentMethod: string;
  addresses: V4ProfileAddress[];
  customFields: V4ProfileCustomField[];
  familySituations: V4ProfileFamilySituation[];
  children: V4EasyPayChildren[];
  employmentEmployeeType?: string | null;
  workPermit?: string | null;
  workPermitValidUntil?: string | null;
  businessUnitDefault?: string | null;
  jointCommitteeDefault?: string | null;
  randstadTalentId?: string | null;
  randstadPositionId?: string | null;
  external?: {
    missingExportRequirements?:
      | 'firstName'
      | 'lastName'
      | 'birthDate'
      | 'gender'
      | 'nationalNumber'
      | 'nationality'
      | 'address'
      | 'familySituation';
  };
};

export type V4ProfileAddress = {
  id: string;
  validFrom: string;
  validUntil: string | null;
  line1: string;
  houseNumber: string;
  postBox: string;
  line2: string;
  zipCode: string;
  city: string;
  state: string;
  countryCode: string;
  external: V4ProfileExternal;
};

export type V4ProfileCustomField = {
  id: string;
  value: string;
  label: string;
  required: boolean;
  disabled: boolean;
  position: string;
};

export type V4ProfileFamilySituation = {
  id: string;
  validFrom: string;
  validUntil: string | null;
  civilState: string;
  handicapped: boolean;
  weddingDate: string;
  spouseHandicapped: boolean;
  spouseHasIncome: boolean;
  childrenDependant: number;
  childrenHandicapped: number;
  othersDependant: number;
  othersHandicapped: number;
  elderlyDependant: number;
  elderlyHandicapped: number;
  elderlyCare: number;
  partnerBirthDate: string;
  partnerFirstName: string;
  partnerLastName: string;
  spouseBirthday: string;
  external: V4ProfileExternal;
};

export type V4ProfileHrContract = {
  id: string;
  careerStartDate: string | null;
  daysWeek: number;
  effectiveHoursPerWeek: number | null;
  endDate: string | null;
  hireDate: string | null;
  fireDate: string | null;
  regime: string | null;
  salaryAmount: number | null;
  salaryPeriod: string | null;
  seniorityDate: string | null;
  standardHoursPerWeek: number | null;
  startDate: string;
  external: V4ProfileExternal;
  wageCompositions: any[];
};

export type V4ProfileMeta = {
  gender: V4ProfileMetaGender[];
  civilState: V4ProfileMetaCivilState[];
  partnerIncome: V4ProfileMetaPartnerIncome[];
  mergingGrossNetCalculation: V4MergingGrossNetCalculation[];
  transportMethods: V4MethodsOfTransportation[];
  spouseOccupation: V4SpouseOccupation[];
  spouseGender: V4SpouseGender[];
  paymentMethods: V4PaymentMethod[];
  childTypes: V4ChildTypes[];
  employeeTypes: V4EmployeeTypes[];
  jointCommittees: V4JointCommitteesTypes[];
};

export type V4ProfileMetaGender = {
  id: string;
  label: string;
};

export type V4ProfileMetaCivilState = {
  id: string;
  label: string;
};

export type V4ProfileMetaPartnerIncome = {
  id: string;
  label: string;
};

export type V4MergingGrossNetCalculation = {
  id: string;
  label: string;
};

export type V4MethodsOfTransportation = {
  id: string;
  label: string;
};

export type V4SpouseOccupation = {
  id: string;
  label: string;
};

export type V4SpouseGender = {
  id: string;
  label: string;
};

export type V4PaymentMethod = {
  id: string;
  label: string;
};

export type V4ChildTypes = {
  id: string;
  label: string;
};

export type V4EmployeeTypes = {
  id: string;
  label: string;
};

export type V4JointCommitteesTypes = {
  id: string;
  label: string;
};

export type V4ProfileFlags = {
  editEmail: boolean;
  editPassword: boolean;
  enableHistory: boolean;
  acertaDayContracts?: boolean;
  /** Linked by the legacy EasyPay module (the person carries an EasyPay employee id). */
  easyPay?: boolean;
  /** The account is linked to its social secretariat through EasyOnline. */
  easyOnline?: boolean;
};

export type V4ProfileExternal = {
  canDelete: boolean;
  exportError: boolean;
  exportable: boolean;
  exported: boolean;
  lastExportAt: boolean;
  exporting: boolean;
  hasDimona: boolean;
  shared: boolean;
  missing: string[] | undefined;
};

export type V4GetProfileResponse = {
  data: V4Profile;
  meta: V4ProfileMeta;
  flags: V4ProfileFlags;
  external: V4ProfileExternal;
};

export type V4GetProfileHrContractsResponse = {
  data: V4ProfileHrContract[];
  fields: {
    workHourReductionTypes: {
      id: string;
      label: string;
    }[];
    schedules: {
      id: string;
      label: string;
      active: boolean;
      friday: number | null;
      monday: number | null;
      sunday: number | null;
      tuesday: number | null;
      saturday: number | null;
      thursday: number | null;
      wednesday: number | null;
    }[];
    contractTypes: {
      id: string;
      label: string;
    }[];
    studentSolidarity: {
      id: string;
      label: string;
    }[];
    outOfServiceReasons: {
      id: string;
      label: string;
    }[];
    employmentStatus: {
      id: string;
      label: string;
    }[];
    divisions: {
      id: string;
      label: string;
    }[];
    invoicingDivisions: {
      id: string;
      label: string;
    }[];
    costCenters: {
      id: string;
      label: string;
    }[];
    transportCodes: {
      id: string;
      label: string;
    }[];
    wageCodeTypes: {
      id: string;
      label: string;
      inputs: {
        decimals: number;
        label: string;
        property: string;
        type: string;
      }[];
    }[];
    wageCodes: {
      active: boolean;
      default: boolean;
      group: string;
      id: string;
      label: string;
      type: string;
      description?: string;
    }[];
    offices: {
      id: '2';
      name: string | null;
      street?: string | null;
      houseNumber?: string | null;
      zipCode?: string | null;
      city?: string | null;
    }[];
    employer: {
      effectiveHours: number;
      standardHours: number;
    };
  };
  connected: {
    profile: boolean;
    familySituations: boolean;
    address: boolean;
  };
  hasContractAccess: boolean;
  missingProfileFields: string[];
  pagination: {
    current_page: number;
    from: number;
    last_page: number;
    per_page: number;
    to: number;
    total: number;
    links: {
      url: string | null;
      label: string;
      active: boolean;
    }[];
  };
};

export type V4GetSettingsResponse = {
  data: {
    weekDaysFullTime: number;
    weekHoursEffective: number;
    weekHoursAverage: number;
    wageCodes: string[];
    paymentMethod: string;
    access: number[];
  };
  fields: {
    paymentMethods: {
      id: string;
      label: string;
      description: string;
    }[];
    wageCodes: {
      id: string;
      label: string;
      group: string;
    }[];
    contractTypes: {
      id: string;
      label: string;
    }[];
  };
};

export type V4EasyPayChildren = {
  id: string;
  name: string;
  birthDate: string;
  type: string;
};

export type V4EasyPayCreatePayload = {
  id: string;
  name: string;
  birthDate: string;
  type: string;
}

export type V4EasyPayEditPayload = {
  id: string;
  name: string;
  birthDate: string;
  type: string;
}

export type V4EasyPayProfileUpdatePayload = {
  paymentMethod?: string;
  employmentStartDate?: string;
}

export type V4UpdateProUserResponse = {
  updateProId: string;
  languageId: string;
  workerClassId: string;
  reasonForEmployment: string;
  modeOfTransport: string;
  functionId: string;
  externalReference: string;
  iceMobileNumber: string;
  yearsOfExperience: string;
  retiredDate: string;
  handicapped: string;
  isRetired: string;
  maritalStatus: string;
  weddingDate: string;
  hasDependantSpouse: string;
  spouseHandicapped: string;
  childrenDependant: string;
  childrenHandicapped: string;
  elderlyDependant: string;
  spouseHasIncome: string;
  othersDependant: string;
  othersHandicapped: string;
  elderlyHandicapped: string;
  elderlyCare: string;
};

export type V4UpdateProPreferencesResponse = {
  locations: {
    id: string;
    name: string;
  }[];
  countries: {
    name: string;
    iso3: string;
    update_pro_country_id: string;
  }[];
  languages: {
    id: string;
    label: string;
    language_code: string;
  }[];
  genders: {
    id: string;
    label: string;
  }[];
  marital_statuses: {
    id: string;
    label: string;
  }[];
  modes_of_transport: {
    id: string;
    label: string;
  }[];
  reasons_for_employment: {
    id: string;
    label: string;
  }[];
  worker_classes: {
    id: string;
    label: string;
  }[];
  functions: {
    category: string;
    class: string;
    companyId: number;
    description: string;
    id: number;
    paritairComiteId: number;
  }[];
};

export type V4UpdateProUserUpdatePayload = Omit<V4UpdateProUserResponse, 'updateProId'>;

export type V4AcertaProfileUpdatePayload = {
  employmentEmployeeType?: string | null;
  workPermit?: string | null;
  workPermitValidUntil?: string | null;
  businessUnitDefault?: string | null;
  jointCommitteeDefault?: string | null;
}

export type V4ProfileEbloxOption = {
  id: string;
  label: string;
};

export type V4ProfileEblox = {
  seniorityDate: string;
  branchNumber: string | null;
  parttime: boolean;
  commuteKmPrivate: number | null;
  commuteKmPublic: number | null;
  function: string | null;
  educationLevel: string | null;
  export: {
    exportable: boolean;
    missingRequirements: string[];
  };
  meta: {
    branches: V4ProfileEbloxOption[];
  };
};

export type V4GetProfileEbloxResponse = {
  data: V4ProfileEblox;
};

export type V4ProfileEbloxUpdatePayload = {
  seniorityDate?: string;
  branchNumber?: string | null;
  parttime?: boolean;
  commuteKmPrivate?: number | null;
  commuteKmPublic?: number | null;
  function?: string | null;
  educationLevel?: string | null;
};
