import { AccountingFeature } from '../types';
import {
  easyOnlineInstalledIds,
  easyOnlinePendingIds,
  hasEasyOnlineTiles,
  isEasyOnlineSlug,
  secretariatName,
  sortCatalog,
  visibleCatalog,
} from './installed';

const feature = (id: number, name: string, preferred = false) =>
  (({ id, name, title: name, preferred_partner: preferred } as unknown) as AccountingFeature);

const HORECAFOCUS = feature(137, 'easy-online-horecafocus', true);
const OTHER_SECRETARIAT = feature(138, 'easy-online-other');
const GENERIC = feature(90, 'easy-online');
const SECUREX = feature(20, 'securex', true);
const CATALOG = [SECUREX, GENERIC, HORECAFOCUS, OTHER_SECRETARIAT];

const ids = (set: Set<number>) => Array.from(set).sort((a, b) => a - b);

describe('isEasyOnlineSlug', () => {
  it("names a secretariat's own tile, not the generic one", () => {
    expect(isEasyOnlineSlug('easy-online-horecafocus')).toBe(true);
    expect(isEasyOnlineSlug('easy-online')).toBe(false);
    expect(isEasyOnlineSlug('easy-online-')).toBe(false);
    expect(isEasyOnlineSlug(undefined)).toBe(false);
  });
});

describe('hasEasyOnlineTiles', () => {
  it('reads the status only for a category showing a secretariat or a generic EasyPay tile', () => {
    expect(hasEasyOnlineTiles(CATALOG)).toBe(true);
    expect(hasEasyOnlineTiles([SECUREX])).toBe(false);
  });
});

describe('easyOnlineInstalledIds', () => {
  // One HR partner link lights every EasyPay tile in the v3 installed list.
  const installed = new Set([90, 137, 138]);

  it('keeps the list as is while the status is unknown', () => {
    expect(ids(easyOnlineInstalledIds(installed, CATALOG, null))).toEqual([90, 137, 138]);
  });

  it('keeps only the linked secretariat, and drops the generic tile its own tile stands for', () => {
    expect(ids(easyOnlineInstalledIds(installed, CATALOG, { state: 'active', secretariat: 'horecafocus' }))).toEqual([
      137,
    ]);
  });

  it('drops every secretariat tile when the account is not installed', () => {
    expect(ids(easyOnlineInstalledIds(installed, CATALOG, { state: 'notInstalled', secretariat: null }))).toEqual([90]);
  });

  it('keeps the installed secretariat tiles while the secretariat is not known yet', () => {
    expect(
      ids(easyOnlineInstalledIds(new Set([137]), CATALOG, { state: 'awaitingActivation', secretariat: null })),
    ).toEqual([137]);
  });
});

describe('easyOnlinePendingIds', () => {
  it('marks the installed secretariat tile pending while the secretariat has not linked the account', () => {
    expect(ids(easyOnlinePendingIds(new Set([137]), CATALOG, { state: 'awaitingActivation' }))).toEqual([137]);
  });

  it('marks nothing once active, or without a status', () => {
    expect(ids(easyOnlinePendingIds(new Set([137]), CATALOG, { state: 'active' }))).toEqual([]);
    expect(ids(easyOnlinePendingIds(new Set([137]), CATALOG, null))).toEqual([]);
  });
});

describe('sortCatalog', () => {
  it('leads with the preferred partners, every card by its name otherwise, whatever is installed', () => {
    const titles = (features: AccountingFeature[]) => features.map((f) => f.title);
    const sorted = sortCatalog(CATALOG);
    const preferred = sorted.filter((f) => f.preferred_partner);
    const others = sorted.filter((f) => !f.preferred_partner);

    expect(sorted.slice(0, preferred.length)).toEqual(preferred);
    expect(titles(others)).toEqual(
      titles(others)
        .slice()
        .sort((a, b) => (a ?? '').localeCompare(b ?? '', 'fr', { sensitivity: 'base' })),
    );
  });
});

describe('secretariatName', () => {
  it('capitalises the secretariat key', () => {
    expect(secretariatName('horecafocus')).toBe('Horecafocus');
    expect(secretariatName(null)).toBe('');
  });
});

describe('visibleCatalog', () => {
  const names = (features: AccountingFeature[]) => features.map((f) => f.name);

  it('drops the generic Easy Online tile once the account is linked to its secretariat', () => {
    expect(names(visibleCatalog(CATALOG, { state: 'active', secretariat: 'horecafocus' }))).toEqual([
      'securex',
      'easy-online-horecafocus',
      'easy-online-other',
    ]);
    expect(names(visibleCatalog(CATALOG, { state: 'awaitingActivation', secretariat: 'horecafocus' }))).not.toContain(
      'easy-online',
    );
  });

  it('keeps it for an account that only exports through it, or while the status is unknown', () => {
    expect(names(visibleCatalog(CATALOG, { state: 'notInstalled', secretariat: null }))).toContain('easy-online');
    expect(names(visibleCatalog(CATALOG, null))).toContain('easy-online');
  });

  it('keeps it when the secretariat has no tile of its own in this catalogue', () => {
    expect(names(visibleCatalog(CATALOG, { state: 'active', secretariat: 'unknown' }))).toContain('easy-online');
  });
});
