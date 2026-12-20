import { AccountingFeature } from '../types';
import { EasyOnlineStatus } from './api';

/*
 * Which EasyOnline tiles read as installed. The marketplace's installed list
 * cannot tell them apart: every secretariat on the EasyPay engine (and the
 * two generic EasyPay tiles) shares one HR partner, so one link lights them
 * all. The account's EasyOnline status (v4) says which secretariat it is
 * actually linked to; this narrows the list to that one.
 */

export const EASY_ONLINE_SLUG_PREFIX = 'easy-online-';

/** The generic EasyPay tiles a secretariat's own tile replaces once the account is linked through it. */
export const LEGACY_EASY_PAY_SLUGS = ['easy-online', 'easypay-group'];

/** A secretariat's own tile (`easy-online-horecafocus`), not the generic `easy-online` one. */
export const isEasyOnlineSlug = (slug: string | null | undefined): boolean =>
  !!slug && slug.startsWith(EASY_ONLINE_SLUG_PREFIX) && slug.length > EASY_ONLINE_SLUG_PREFIX.length;

/** Whether a category shows a tile this rule decides on — the status is only read then. */
export const hasEasyOnlineTiles = (catalog: AccountingFeature[]): boolean =>
  catalog.some((feature) => isEasyOnlineSlug(feature.name) || LEGACY_EASY_PAY_SLUGS.includes(feature.name));

/**
 * The installed ids, with the EasyOnline tiles corrected: a secretariat's tile
 * only when the account is linked to that secretariat, and the generic tiles
 * dropped when the account's own secretariat tile stands for the link. Without
 * a status (still loading, or not readable by this viewer) the list is left as is.
 */
export const easyOnlineInstalledIds = (
  installed: Set<number>,
  catalog: AccountingFeature[],
  status: Pick<EasyOnlineStatus, 'state' | 'secretariat'> | null | undefined,
): Set<number> => {
  const ids = new Set(installed);
  if (!status) return ids;

  // null: not installed; undefined: installed, the secretariat not asked yet
  const linked = status.state === 'notInstalled' ? null : status.secretariat || undefined;
  const ownTile =
    typeof linked === 'string'
      ? catalog.find((feature) => feature.name === `${EASY_ONLINE_SLUG_PREFIX}${linked}`)
      : undefined;

  catalog.forEach((feature) => {
    if (!ids.has(feature.id)) return;

    if (isEasyOnlineSlug(feature.name)) {
      const isTheLinkedOne = linked === undefined || feature.name === `${EASY_ONLINE_SLUG_PREFIX}${linked}`;
      if (linked === null || !isTheLinkedOne) ids.delete(feature.id);
    } else if (LEGACY_EASY_PAY_SLUGS.includes(feature.name) && ownTile !== undefined) {
      ids.delete(feature.id);
    }
  });

  return ids;
};

/** The generic tile a secretariat's own tile replaces: the same EasyPay link (HR partner `easy-online`). */
export const GENERIC_EASY_ONLINE_SLUG = 'easy-online';

/**
 * The catalogue an account sees: once it is linked to its secretariat, the generic Easy Online
 * tile is the same link under another name, so only the secretariat's own tile stays. Accounts
 * that only export their timesheets through the generic tile keep it.
 */
export const visibleCatalog = (
  catalog: AccountingFeature[],
  status: Pick<EasyOnlineStatus, 'state' | 'secretariat'> | null | undefined,
): AccountingFeature[] => {
  if (!status || status.state === 'notInstalled' || !status.secretariat) return catalog;

  const ownTile = catalog.some((feature) => feature.name === `${EASY_ONLINE_SLUG_PREFIX}${status.secretariat}`);
  if (!ownTile) return catalog;

  return catalog.filter((feature) => feature.name !== GENERIC_EASY_ONLINE_SLUG);
};

/**
 * The installed secretariat tiles still waiting for the secretariat to link the account to its
 * back office: their card reads "pending" instead of "installed".
 */
export const easyOnlinePendingIds = (
  installed: Set<number>,
  catalog: AccountingFeature[],
  status: Pick<EasyOnlineStatus, 'state'> | null | undefined,
): Set<number> => {
  if (!status || status.state !== 'awaitingActivation') return new Set();

  return new Set(
    catalog
      .filter((feature) => isEasyOnlineSlug(feature.name) && installed.has(feature.id))
      .map((feature) => feature.id),
  );
};

/**
 * The preferred partners first, then every card by its name, alphabetically (2026-11-10), whether
 * installed or not: the « installed » filter is where the account finds what it uses.
 */
export const sortCatalog = (features: AccountingFeature[]): AccountingFeature[] =>
  [...features].sort(
    (a, b) =>
      Number(!!b.preferred_partner) - Number(!!a.preferred_partner) ||
      (a.title ?? '').localeCompare(b.title ?? '', 'fr', { sensitivity: 'base' }),
  );

/** `horecafocus` → `Horecafocus`: the secretariat's key is its name in lower case. */
export const secretariatName = (key: string | null | undefined): string =>
  !key ? '' : key.charAt(0).toUpperCase() + key.slice(1);
