import { lockedFor, lockingPackTitle } from './pack-lock';
import { AccountingFeature } from './types';

const mcp = ({
  name: 'mcp-claude',
  new_pricing_only: true,
  pack_availability: {
    locked_by_pack: false,
    included_in_pack: false,
    available_in_packs: [{ id: 3, name: 'pro', title: 'Pack Pro', price: 9900 }],
  },
} as unknown) as AccountingFeature;

describe('lockedFor', () => {
  it('locks a new-pricing-only card for a legacy-pricing account, and names its pack', () => {
    expect(lockedFor(mcp, false)).toBe(true);
    expect(lockedFor(mcp, true)).toBe(false);
    expect(lockingPackTitle(mcp)).toBe('Pack Pro');
  });

  it('follows the pack lock otherwise', () => {
    const locked = {
      ...mcp,
      new_pricing_only: false,
      pack_availability: { ...mcp.pack_availability, locked_by_pack: true },
    } as AccountingFeature;
    expect(lockedFor(locked, true)).toBe(true);
  });
});
