export type DpaeStatus =
  | 'draft'
  | 'validated'
  | 'pending'
  | 'submitted'
  | 'accepted'
  | 'rejected'
  | 'error';

export type DpaeUrgency = 'high' | 'medium' | 'normal' | 'overdue';

export type DpaeAnomalySeverity = 'blocking' | 'warning';

export type DpaeAnomalyAppliesTo = 'department' | 'employee' | 'contract' | 'dpae' | 'internal';

export type DpaeAnomalySalarie = {
  nir?: string;
  nom?: string;
  prenoms?: string;
};

export type DpaeAnomaly = {
  code?: string;
  severity: DpaeAnomalySeverity;
  message?: string;
  field?: string;
  applies_to?: DpaeAnomalyAppliesTo;
  is_known?: boolean;
  numero_ligne?: string;
  salarie?: DpaeAnomalySalarie;
};

export type DpaeAnomalySummary = {
  total: number;
  blocking: number;
  warning: number;
};

export type DpaeListItem = {
  id: number;
  dpae_reference: string | null;
  status: DpaeStatus;
  employee: {
    first_name: string;
    last_name: string;
    email?: string;
    record_id?: string;
    display_name?: string;
    picture?: string;
    initials?: string;
  };
  contract: {
    start_date: string;
    start_time: string;
    type: string;
    hours_week: number;
  };
  urgency: DpaeUrgency;
  days_until_start: number;
  can_submit: boolean;
  has_errors: boolean;
  validation_errors: string[] | null;
  anomaly_summary?: DpaeAnomalySummary;
  submitted_at: string | null;
  accepted_at: string | null;
  created_at: string;
  submitted_by: string | null;
};

export type GetDpaeListParams = {
  status?: DpaeStatus;
  urgency?: DpaeUrgency;
};

export type GetDpaeListResponse = {
  success: boolean;
  dpae_list: DpaeListItem[];
  count: number;
};

export type DpaeEmployer = {
  siret?: string;
  name?: string;
  address?: string;
  zip?: string;
  city?: string;
  ape_code?: string;
};

export type DpaeEmployee = {
  first_name?: string;
  last_name?: string;
  record_id?: string;
  birthdate?: string;
  nss?: string;
  address?: string;
  zip?: string;
  city?: string;
  email?: string;
  phone?: string;
};

export type DpaeContract = {
  start_date?: string;
  start_time?: string;
  end_date?: string | null;
  type?: string;
  hours_week?: number;
};

export type DpaeType = {
  id: number;
  dpae_reference: string | null;
  status: DpaeStatus;
  employer?: DpaeEmployer;
  employee?: DpaeEmployee;
  contract?: DpaeContract;
  urgency: DpaeUrgency;
  days_until_start: number;
  can_submit: boolean;
  is_submitted: boolean;
  has_errors: boolean;
  validation_errors: string[] | null;
  error_message: string | null;
  urssaf_request?: string | null;
  urssaf_response?: string | null;
  created_at: string;
  validated_at: string | null;
  submitted_at: string | null;
  accepted_at: string | null;
};

export type DpaeDetailTracking = {
  urgency: DpaeUrgency;
  days_until_start: number;
  can_submit: boolean;
  is_submitted: boolean;
  has_errors: boolean;
};

export type DpaeDetailValidation = {
  errors: string[] | null;
  error_message: string | null;
};

export type DpaeRetourEntry = {
  publication: string;
  production: string;
  nature: string;
  statut: string;
  id: string;
  url: string;
};

export type DpaeRetours = {
  raw_xml?: string;
  retours: DpaeRetourEntry[];
  fetched_at: string | null;
};

export type DpaeDetailUrssaf = {
  request: Record<string, unknown> | null;
  response: Record<string, unknown> | null;
  retours: DpaeRetours | null;
  anomalies: DpaeAnomaly[];
};

export type DpaeDetailDates = {
  created_at: string;
  updated_at: string;
  validated_at: string | null;
  submitted_at: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
};

export type DpaeDetailShyfterContract = {
  id: number;
  startdate: string;
  enddate: string | null;
};

export type DpaeDetail = {
  id: number;
  dpae_reference: string | null;
  urssaf_response_id: string | null;
  status: DpaeStatus;
  employer: DpaeEmployer;
  employee: DpaeEmployee;
  contract: DpaeContract;
  tracking: DpaeDetailTracking;
  validation: DpaeDetailValidation;
  urssaf: DpaeDetailUrssaf;
  dates: DpaeDetailDates;
  shyfter_contract: DpaeDetailShyfterContract | null;
};

export type GetDpaeDetailResponse = {
  success: boolean;
  dpae: DpaeDetail;
};

export type CreateDpaeManualPayload = {
  department_id: number;
  ressource_record_id: string;
  contract_start_date: string;
  contract_start_time: string;
  contract_end_date?: string | null;
  contract_type: string;
  contract_hours_week?: number | null;
};

export type UpdateDpaeManualPayload = CreateDpaeManualPayload;

export type DpaeManualFormValues = {
  ressource_record_id: string | undefined;
  contract: {
    start_date: moment.Moment | null;
    start_time: moment.Moment | null;
    end_date: moment.Moment | null;
    type: string;
    hours_week: number | null;
  };
}