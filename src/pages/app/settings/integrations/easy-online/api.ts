import api from '@/api';

/*
 * The account's link with its social secretariat on the EasyPay engine
 * (Horecafocus first), served by v4 (`easy-online/status`, `easy-online/sync`,
 * `DELETE easy-online`). Codes only — states, EasyPay field names, reasons —
 * the screens word them.
 */

export type EasyOnlineState = 'notInstalled' | 'awaitingActivation' | 'rejected' | 'expired' | 'active';

export interface EasyOnlineSyncRun {
  /** `running`, `success` or `failed`. */
  status: string;
  startedAt: string;
  finishedAt?: string | null;
  /** Workers per outcome; null while running or when the run itself failed. */
  counts?: Record<string, number> | null;
}

export interface EasyOnlineFailedEmployee {
  recordId: string;
  firstName?: string | null;
  lastName?: string | null;
  failedAt: string;
  fields: { field: string; reason: string }[];
}

export interface EasyOnlineStatus {
  state: EasyOnlineState;
  secretariat?: string | null;
  employerNumber?: string | null;
  requestedAt?: string | null;
  decidedAt?: string | null;
  rejectionReason?: string | null;
  lastImport?: EasyOnlineSyncRun | null;
  lastPush?: EasyOnlineSyncRun | null;
  pendingApprovalCount: number;
  failedEmployees: EasyOnlineFailedEmployee[];
}

export const fetchEasyOnlineStatus = async (): Promise<EasyOnlineStatus> => {
  const { response } = await api<{ data: EasyOnlineStatus }>('easy-online/status');
  return response.data;
};

/** Sends what is waiting, then imports. Answers at once (202): the runs are queued. */
export const syncEasyOnline = async (): Promise<void> => {
  await api('easy-online/sync', { method: 'POST' });
};

/**
 * Uninstalls the account's secretariat tile. The v3 marketplace cannot: on legacy pricing it only
 * infers the tile from the payroll partner link, and answers "feature not installed".
 */
export const uninstallEasyOnline = async (): Promise<void> => {
  await api('easy-online', { method: 'DELETE' });
};

export interface EasyOnlineHeldBackField {
  /** The EasyPay field (`street`, `firstName`…). */
  field: string;
  /** `too_long`, `unmapped` or `invalid`. */
  reason: string;
}

export interface EasyOnlineSyncEvent {
  changedAt: string;
  /** `completed`, `failed`, `retry`, `ignored` or `pending`. */
  status: string;
  fields: string[];
  heldBack: EasyOnlineHeldBackField[];
}

export interface ProfileEasyOnline {
  linkState: 'linked' | 'toCreate' | 'pendingApproval';
  secretariat?: string | null;
  employeeNumber?: string | null;
  lastImportAt?: string | null;
  lastPushAt?: string | null;
  errors: EasyOnlineHeldBackField[];
  events: EasyOnlineSyncEvent[];
}

/** A person's link with the secretariat, read only: their profile tab. */
export const fetchProfileEasyOnline = async (recordId: string): Promise<ProfileEasyOnline> => {
  const { response } = await api<{ data: ProfileEasyOnline }>(`profiles/${recordId}/easy-online`);
  return response.data;
};

export interface SentEmployee {
  secretariat: string;
  employeeNumber: string;
}

/**
 * Sends the person to the secretariat, which creates them as a worker numbered with their record
 * id. On a click only. A 422 lists, per EasyPay field, why it could not be sent (`missing`,
 * `unmapped`, `invalid`, `too_long`), or under `profile` why nothing can be; a 502 carries
 * EasyPay's own `reasons` when it refused.
 */
export const sendProfileToEasyOnline = async (recordId: string): Promise<SentEmployee> => {
  const { response } = await api<{ data: SentEmployee }>(`profiles/${recordId}/easy-online`, { method: 'POST' });
  return response.data;
};

/** Where, in Shyfter, each EasyPay field is entered: the profile's identity or its address. */
const ADDRESS_FIELDS = ['street', 'houseNbr', 'boxNbr', 'postalCode', 'city', 'countryCode'];

export interface EasyOnlineSendProblem {
  field: string;
  reason: string;
  place: 'identity' | 'address';
}

export type EasyOnlineSendOutcome =
  | { kind: 'incomplete'; problems: EasyOnlineSendProblem[] }
  | { kind: 'refused'; reasons: string[] }
  | { kind: 'failed'; message?: string };

/** What a refused send says: the fields to correct and where, the secretariat's own reasons, or one message. */
export const easyOnlineSendOutcome = (
  status: number | undefined,
  body: any,
  message?: string,
): EasyOnlineSendOutcome => {
  const errors = body && typeof body.errors === 'object' ? (body.errors as Record<string, unknown>) : null;

  if (status === 422 && errors) {
    const problems = Object.keys(errors)
      .filter((field) => field !== 'profile')
      .map((field) => {
        const reasons = errors[field];
        return {
          field,
          reason: String((Array.isArray(reasons) ? reasons[0] : reasons) ?? ''),
          place: ADDRESS_FIELDS.includes(field) ? ('address' as const) : ('identity' as const),
        };
      });
    if (problems.length > 0) return { kind: 'incomplete', problems };

    const profile = errors.profile;
    return { kind: 'failed', message: Array.isArray(profile) ? String(profile[0]) : message };
  }

  if (status === 502 && body && Array.isArray(body.reasons) && body.reasons.length > 0) {
    return { kind: 'refused', reasons: body.reasons.map(String) };
  }

  return { kind: 'failed', message: body?.message ?? message };
};
