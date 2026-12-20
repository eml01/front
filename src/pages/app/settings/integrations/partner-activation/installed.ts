import { AccountingFeature } from '../types';
import { PartnerActivationStatus } from './api';

/*
 * Tiles whose partner switches their automatic part on from an e-mailed link (v4
 * `HrPartnerActivationFlow`): installed, they work by hand at once; the partner's answer turns the
 * automation on. The status's `integration` is the tile's name.
 */

/**
 * UCM: enters the client's SFTP access, then timesheets reach it on their own.
 * Liantis: enters the client's file number and API access, then its employees and contracts are imported.
 */
export const PARTNER_ACTIVATION_SLUGS = ['ucm', 'liantis'];

/** The texts that say what the partner's answer switches on: it differs per partner. */
export interface PartnerActivationTextKeys {
  manualHint: string;
  awaitingHint: string;
  rejectedHint: string;
  pendingTooltip: string;
  installPendingManual: string;
}

// UCM's wording: employees synced, timesheets dropped on its SFTP
const DEFAULT_TEXT_KEYS: PartnerActivationTextKeys = {
  manualHint: 'PARTNER_ACTIVATION.MANUAL_HINT',
  awaitingHint: 'PARTNER_ACTIVATION.AWAITING_HINT',
  rejectedHint: 'PARTNER_ACTIVATION.REJECTED_HINT',
  pendingTooltip: 'PARTNER_ACTIVATION.PENDING_TOOLTIP',
  installPendingManual: 'PARTNER_ACTIVATION.INSTALL_PENDING_MANUAL',
};

// Liantis: employees and contracts imported; no SFTP, and no client number asked at install
const LIANTIS_TEXT_KEYS: PartnerActivationTextKeys = {
  manualHint: 'PARTNER_ACTIVATION.LIANTIS.MANUAL_HINT',
  awaitingHint: 'PARTNER_ACTIVATION.LIANTIS.AWAITING_HINT',
  rejectedHint: 'PARTNER_ACTIVATION.LIANTIS.REJECTED_HINT',
  pendingTooltip: 'PARTNER_ACTIVATION.LIANTIS.PENDING_TOOLTIP',
  installPendingManual: 'PARTNER_ACTIVATION.LIANTIS.INSTALL_PENDING_MANUAL',
};

export const partnerActivationTextKeys = (slug: string | null | undefined): PartnerActivationTextKeys =>
  slug === 'liantis' ? LIANTIS_TEXT_KEYS : DEFAULT_TEXT_KEYS;

export const isPartnerActivationSlug = (slug: string | null | undefined): boolean =>
  !!slug && PARTNER_ACTIVATION_SLUGS.includes(slug);

/** Whether a category shows such a tile — the status is only read then. */
export const hasPartnerActivationTiles = (catalog: AccountingFeature[]): boolean =>
  catalog.some((feature) => isPartnerActivationSlug(feature.name));

/** The installed tiles whose partner has not answered yet: their card reads "automation pending". */
export const partnerActivationPendingIds = (
  installed: Set<number>,
  catalog: AccountingFeature[],
  status: Pick<PartnerActivationStatus, 'state' | 'integration'> | null,
): Set<number> => {
  if (status?.state !== 'awaitingActivation') return new Set();

  return new Set(
    catalog
      .filter(
        (feature) =>
          isPartnerActivationSlug(feature.name) && feature.name === status.integration && installed.has(feature.id),
      )
      .map((feature) => feature.id),
  );
};
