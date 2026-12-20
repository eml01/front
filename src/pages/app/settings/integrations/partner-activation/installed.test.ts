import { AccountingFeature } from '../types';
import {
  hasPartnerActivationTiles,
  isPartnerActivationSlug,
  partnerActivationPendingIds,
  partnerActivationTextKeys,
} from './installed';

const feature = (id: number, name: string) => (({ id, name, title: name } as unknown) as AccountingFeature);

const UCM = feature(12, 'ucm');
const SECUREX = feature(20, 'securex');
const CATALOG = [SECUREX, UCM];

const awaiting = { state: 'awaitingActivation' as const, integration: 'ucm' };

describe('isPartnerActivationSlug', () => {
  it('names the tiles a partner activates', () => {
    expect(isPartnerActivationSlug('ucm')).toBe(true);
    expect(isPartnerActivationSlug('liantis')).toBe(true);
    expect(isPartnerActivationSlug('liantis-sync')).toBe(false);
    expect(isPartnerActivationSlug('ucm-sync')).toBe(false);
    expect(isPartnerActivationSlug(undefined)).toBe(false);
  });
});

describe('hasPartnerActivationTiles', () => {
  it('reads the status only for a category showing such a tile', () => {
    expect(hasPartnerActivationTiles(CATALOG)).toBe(true);
    expect(hasPartnerActivationTiles([SECUREX])).toBe(false);
  });
});

describe('partnerActivationPendingIds', () => {
  it('marks the installed tile while its partner has not answered', () => {
    expect(Array.from(partnerActivationPendingIds(new Set([12, 20]), CATALOG, awaiting))).toEqual([12]);
  });

  it('marks nothing once answered, refused or unreadable, or when the tile is not installed', () => {
    expect(partnerActivationPendingIds(new Set([12]), CATALOG, { ...awaiting, state: 'active' }).size).toBe(0);
    expect(partnerActivationPendingIds(new Set([12]), CATALOG, { ...awaiting, state: 'rejected' }).size).toBe(0);
    expect(partnerActivationPendingIds(new Set([12]), CATALOG, null).size).toBe(0);
    expect(partnerActivationPendingIds(new Set([20]), CATALOG, awaiting).size).toBe(0);
  });

  it('marks only the tile the status is about', () => {
    expect(partnerActivationPendingIds(new Set([12]), CATALOG, { ...awaiting, integration: 'horecafocus' }).size).toBe(
      0,
    );
  });
});

describe('partnerActivationTextKeys', () => {
  it('words the automation per partner: an import for Liantis, the SFTP wording otherwise', () => {
    expect(partnerActivationTextKeys('liantis').awaitingHint).toBe('PARTNER_ACTIVATION.LIANTIS.AWAITING_HINT');
    expect(partnerActivationTextKeys('ucm').awaitingHint).toBe('PARTNER_ACTIVATION.AWAITING_HINT');
    expect(partnerActivationTextKeys(undefined).pendingTooltip).toBe('PARTNER_ACTIVATION.PENDING_TOOLTIP');
  });
});
