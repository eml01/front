export type V4PendingRegistration = {
  registration_id: string;
  record_id: string | null;
  name: string;
  email: string;
  hash: string;
  needs_correct_email: boolean;
  created_at: number;
  last_sent_at: number | null;
  completed_at: number | null;
  deleted_at: number | null;
  can_send: boolean;
  can_edit_email: boolean;
  can_link: boolean;
  can_delete: boolean;
  can_restore: boolean;
  can_reopen: boolean;
};

export type V4PendingRegistrationAuditChange = {
  old?: unknown;
  new?: unknown;
};

export type V4PendingRegistrationAudit = {
  id?: string | number;
  event: string;
  author: string | null;
  created_at: string;
  changes: { [field: string]: V4PendingRegistrationAuditChange } | null;
  meta: { [key: string]: unknown } | null;
};

export type V4PendingRegistrationAuditsResponse = {
  data: V4PendingRegistrationAudit[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type PendingRegistrationListType = 'completed' | 'deleted';

export type GetPendingRegistrationsParams = {
  type?: PendingRegistrationListType;
  recordId?: string;
  page?: number;
};

export type V4PendingRegistrationsResponse = {
  data: V4PendingRegistration[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type RegistrationAuditFilters = {
  event?: string;
  from?: string;
  to?: string;
};

export type GetRegistrationAuditsParams = RegistrationAuditFilters & {
  page?: number;
  perPage?: number;
};

export type UpdateRegistrationEmailPayload = {
  email: string;
  sendInvitation: boolean;
};

export type LinkRegistrationPayload = {
  recordId: string;
};
