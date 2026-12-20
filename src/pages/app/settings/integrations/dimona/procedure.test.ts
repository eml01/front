import { AccountingFeature } from '../types';
import { dimonaSetupPending, withFreshSetupState } from './procedure';

/*
 * Dimona reads "pending" until its ONSS connection is saved; once saved, the open detail
 * takes the reloaded state and reads "installed" without a page refresh.
 */

const dimona = (setupPending: boolean, extra: Partial<AccountingFeature> = {}) =>
  (({ id: 7, name: 'dimona', setup_pending: setupPending, ...extra } as unknown) as AccountingFeature);

describe('withFreshSetupState', () => {
  it('clears the pending state of the open detail once the catalogue says the setup is done', () => {
    const fields = [{ name: 'onss_number' }];
    const open = dimona(true, { fields } as any);

    const refreshed = withFreshSetupState(open, [dimona(false)]);

    expect(refreshed?.setup_pending).toBe(false);
    expect(dimonaSetupPending(refreshed as AccountingFeature, true)).toBe(false);
    expect((refreshed as any).fields).toBe(fields);
  });

  it('keeps the open detail as it is when the catalogue no longer lists it', () => {
    const open = dimona(true);

    expect(withFreshSetupState(open, [])).toBe(open);
  });

  it('leaves a closed detail closed', () => {
    expect(withFreshSetupState(null, [dimona(false)])).toBeNull();
  });
});
