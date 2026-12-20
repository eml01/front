import api from '@/api';

/*
 * An integration its partner activates from an e-mailed link (v4 `partner-activation/status`):
 * UCM enters the client's SFTP access, then timesheets reach it on their own. Until then the tile
 * works by hand. Codes only — the screens word them. Never carries the access itself.
 */

export type PartnerActivationState =
  | 'notInstalled'
  | 'manual'
  | 'awaitingActivation'
  | 'rejected'
  | 'expired'
  | 'active';

export interface PartnerActivationStatus {
  state: PartnerActivationState;
  hrPartnerId?: string | null;
  /** The tile it belongs to: `ucm`. */
  integration?: string | null;
  /** What the partner confirmed once active: UCM's client number. */
  partnerReference?: string | null;
  requestedAt?: string | null;
  decidedAt?: string | null;
  rejectionReason?: string | null;
}

export const fetchPartnerActivationStatus = async (): Promise<PartnerActivationStatus> => {
  const { response } = await api<PartnerActivationStatus>('partner-activation/status');
  return response;
};
