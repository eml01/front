export type PayslipStatus =
  | 'pending_extraction'
  | 'failed_extraction'
  | 'pending'
  | 'auto_assigned'
  | 'manually_assigned'
  | 'rejected'
  | 'approved';

/** Why the backend could not file a payslip on its own. */
export type PayslipDetectionReason =
  | 'not_a_payslip'
  | 'several_employees_in_one_document'
  | 'identity_conflict'
  | 'no_information_detected'
  | 'no_matching_collaborator'
  | 'extraction_failed'
  | 'extraction_timed_out';

export interface PayslipDetection {
  assigned: boolean;
  reason: PayslipDetectionReason | null;
  /** The client has to fill the information in themselves. */
  needs_manual_input: boolean;
  /** The file also holds several employees and has to be split by hand. */
  needs_manual_split: boolean;
  document_type?: string | null;
}

export interface PayslipFile {
  id: number;
  import_log_id: number;
  department_id: number;
  account_id?: number;
  country: string;
  national_number?: string;
  last_name?: string;
  first_name?: string;
  full_name?: string;
  period_month?: string;
  period_year?: string;
  gross_amount?: number;
  net_amount?: number;
  currency?: string;
  pdf_filename: string;
  pdf_url: string;
  pages: number[];
  total_pages: number;
  record_id?: number;
  assigned_by?: number;
  assigned_at?: string;
  status: PayslipStatus;
  confidence?: 'high' | 'medium' | 'low';
  extraction_data?: {
    nir?: string;
    nir_validated?: boolean;
    confidence?: string;
  };
  validation_notes?: {
    nir_validated?: boolean;
    name_match?: {
      match: boolean;
      similarity: number;
    };
    match_method?: string;
    detection?: PayslipDetection;
  };
  assigned_by_user?: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    full_name: string;
  };
  created_at: string;
  updated_at: string;
}

export interface PayslipImportLog {
  id: number;
  department_id: number;
  account_id?: number;
  country: string;
  month_year: string;
  original_filename: string;
  status: string;
  total_pages: number;
  successful: number;
  failed: number;
  rejected: number;
  details?: PayslipFile[] | {
    stored?: number;
    step?: string;
    errors?: string[];
  };
  created_by?: number;
  created_at: string;
  updated_at: string;
  payslips?: PayslipFile[];
}

export interface PayslipUploadResponse {
  success: boolean;
  data: {
    log_id: number;
    message: string;
  };
  log_id?: number;
}

export interface PayslipExtractResponse {
  success: boolean;
  data: PayslipFile;
}

export interface PayslipExtractAllResponse {
  success: boolean;
  data: {
    extracted: Array<{
      id: number;
      status: PayslipStatus;
      record_id?: number;
      name?: string;
    }>;
    failed: Array<{
      id: number;
      error: string;
    }>;
    stats: {
      total: number;
      successful: number;
      failed: number;
    };
  };
}

export interface PayslipListResponse {
  success: boolean;
  data: PayslipFile[];
  total: number;
  filters_applied?: {
    status?: PayslipStatus[];
    record_id?: number;
  };
}

export interface PayslipAssignResponse {
  success: boolean;
  message: string;
  data: {
    payslip_file_id: number;
    record_id: number;
    user_name: string;
    uploaded_to_user: boolean;
  };
}

export interface PayslipBatchAssignRequest {
  department_id: number;
  assignments: Array<{
    payslip_ids: number[];
    record_id: number;
  }>;
  upload_to_user?: boolean;
}

export interface PayslipBatchAssignResponse {
  success: boolean;
  message: string;
  data: {
    successful: Array<{
      payslip_ids: number[];
      record_id: number;
      user_name: string;
    }>;
    failed: Array<{
      payslip_ids: number[];
      error: string;
    }>;
    stats: {
      total: number;
      successful: number;
      failed: number;
    };
  };
}

export interface PayslipHistoryResponse {
  success: boolean;
  data: PayslipImportLog[];
}

export interface PayslipLogResponse {
  success: boolean;
  data: PayslipImportLog;
}

export interface ValidateNationalNumberRequest {
  number: string;
  country: string;
}

export interface ValidateNationalNumberResponse {
  success: boolean;
  valid: boolean;
  normalized: string;
  field_name: string;
  expected_length: number;
}

