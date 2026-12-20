import { AccountingFeature } from './types';

/**
 * Whether a card is locked for this account: by its pack (v3's `locked_by_pack`), or because it is
 * sold on new pricing only and the account is on legacy pricing. v3 lists such a feature to legacy
 * pricing too since 2026-11-10 (Lionel: the MCP connectors stay shown, marked « Pack Pro ») and
 * refuses its install (`new_pricing_only`).
 */
export const lockedFor = (feature: AccountingFeature, newPricing: boolean): boolean =>
  (feature.pack_availability?.locked_by_pack ?? false) || (!!feature.new_pricing_only && !newPricing);

/** The pack a locked card names (« Pack Pro »): the first of the packs that hold it, as v3 lists them. */
export const lockingPackTitle = (feature: AccountingFeature): string | null => {
  const pack = feature.pack_availability?.available_in_packs?.[0];
  return pack ? pack.title || pack.name || null : null;
};
