import { AccountingFeature, IntegrationGroup } from './types';

/*
 * The marketplace's seven tabs (plan « Réorganisation des intégrations », 2026-11-10) and which one
 * each feature is drawn in. PRESENTATION ONLY: the backend's `category` (productivity, pay, data-sync,
 * training) stays what it is — it also decides which pay offers an SSA or UCM install switches off,
 * and which fields the configure read returns — so nothing is moved there: the whole catalogue is
 * read once and its cards are sorted here, by slug. The same table as the v4 app's
 * (features/settings/utils/integrations/integration-tab-of.ts): keep both in step.
 */

export const INTEGRATION_TABS = ['pay', 'declarations', 'pos', 'management', 'staffing', 'ai-api', 'training'] as const;
export type IntegrationTab = typeof INTEGRATION_TABS[number];

/**
 * Not offered in the catalogue: the Chift tills, the temp agencies not opened yet, the till
 * connectors with nothing behind them (Cashmag, Cashpad, Fulleapps), Lightspeed's K and L series (its
 * mail export is the one card), the native options. An account that holds one keeps it: nothing is
 * uninstalled.
 */
const HIDDEN = new Set([
  'chift-clyo',
  'chift-trevi',
  'chift-laddition',
  'randstad',
  'tempoteam',
  'dajobs',
  'cashmag',
  'cashpad',
  'fulleapps',
  'lightspeed-k',
  'lightspeed-l',
  'point-of-sale',
  'attributes',
  // a partner's sync next to its main card: only the main one is drawn (Lionel, 2026-11-10)
  'acerta-sync',
  'attentia-sync',
  'easy-pay-sync',
  'liantis-sync',
  'sd-worx-sync',
  'ucm-sync',
]);

const BY_SLUG: Record<string, IntegrationTab> = {
  // Paie: the secretariats, their exports and their syncs
  acerta: 'pay',
  'acerta-sync': 'pay',
  'arno-hr': 'pay',
  attentia: 'pay',
  'attentia-sync': 'pay',
  ceges: 'pay',
  'easy-online': 'pay',
  'easypay-group': 'pay',
  'easy-pay-sync': 'pay',
  'eblox-sdworkx': 'pay',
  'group-s': 'pay',
  liantis: 'pay',
  'liantis-sync': 'pay',
  peoplepay: 'pay',
  pointhr: 'pay',
  'salary-solution-sync': 'pay',
  'sd-workx': 'pay',
  'sd-worx-sync': 'pay',
  silae: 'pay',
  sodalis: 'pay',
  sodibe: 'pay',
  sodiwe: 'pay',
  ssci: 'pay',
  ucm: 'pay',
  'ucm-sync': 'pay',
  // Déclarations sociales
  dimona: 'declarations',
  'daily-dimona': 'declarations',
  'check-in-out-at-work': 'declarations',
  // Caisses
  restomax: 'pos',
  zelty: 'pos',
  'lightspeed-mail': 'pos',
  'clyo-mail': 'pos',
  popina: 'pos',
  odoo: 'pos',
  izipass: 'pos',
  // Réservations & gestion
  zenchef: 'management',
  growzer: 'management',
  talan: 'management',
  rosaly: 'management',
  grainz: 'management',
  dvore: 'management',
  // Personnel & intérim
  outsource: 'staffing',
  'absolute-you': 'staffing',
  'update-pro': 'staffing',
  flexer: 'staffing',
  nowjobs: 'staffing',
  // IA & API (both Shyfter APIs show as moved to the v4, lib/v4OnlyFeatures)
  'shyfter-api': 'ai-api',
  'shyfter-api-old': 'ai-api',
  'mcp-claude': 'ai-api',
  'mcp-openai': 'ai-api',
};

/** Families named by a prefix: each secretariat's Easy Online tile, the Partena and Securex offers, the trainings. */
const BY_PREFIX: [string, IntegrationTab][] = [
  ['easy-online-', 'pay'],
  ['partena-', 'pay'],
  ['securex-', 'pay'],
  ['training-', 'training'],
];

/** A feature the table does not know yet is drawn by its backend category rather than lost. */
const BY_CATEGORY: Record<IntegrationGroup, IntegrationTab> = {
  pay: 'pay',
  training: 'training',
  productivity: 'pos',
  'data-sync': 'staffing',
};

/** The tab a feature is drawn in, from its slug (and its backend category); null: not offered. */
export function integrationTabOf(feature: Pick<AccountingFeature, 'name' | 'category'>): IntegrationTab | null {
  if (HIDDEN.has(feature.name)) return null;
  const named = BY_SLUG[feature.name];
  if (named) return named;
  const family = BY_PREFIX.find(([prefix]) => feature.name.startsWith(prefix));
  if (family) return family[1];
  return BY_CATEGORY[feature.category as IntegrationGroup] ?? null;
}

/** The names a card shows instead of the backend's title: the mail export is « Lightspeed ». Brand names. */
const CARD_TITLES: Record<string, string> = {
  'lightspeed-mail': 'Lightspeed',
  'clyo-mail': 'Clyo',
  'eblox-sdworkx': 'SD Worx - Eblox HR',
};

/** A tab's cards, in the backend's order, each under the name the catalogue shows. */
export function featuresOfTab(features: AccountingFeature[], tab: IntegrationTab): AccountingFeature[] {
  return features
    .filter((feature) => integrationTabOf(feature) === tab)
    .map((feature) => (CARD_TITLES[feature.name] ? { ...feature, title: CARD_TITLES[feature.name] } : feature));
}

/** Where an old category URL (productivity, data-sync) leads now: the tab of the feature it names, else the tab most of its cards went to. */
export function legacyCategoryTab(category: 'productivity' | 'data-sync', app: string | null): IntegrationTab {
  const fallback: IntegrationTab = category === 'productivity' ? 'pos' : 'staffing';
  if (!app) return fallback;
  return integrationTabOf({ name: app, category }) ?? fallback;
}

/** The translation key of a tab's title and description. */
export const tabKey = (tab: IntegrationTab): string => `SETTINGS.INTEGRATIONS.TABS.${tab.toUpperCase()}`;
