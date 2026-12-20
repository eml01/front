import { showsPendingCollaborators } from './pendingCollaborators';

describe('showsPendingCollaborators', () => {
  it('shows the list where people may register themselves, waiting or not', () => {
    expect(
      showsPendingCollaborators(
        { userSubscription: true },
        { users: { pending: 0, validation: 0, total: 0, registrations: 0 } },
      ),
    ).toBe(true);
  });

  it('shows the list without self-registration as soon as an import left people waiting', () => {
    expect(
      showsPendingCollaborators(
        { userSubscription: false },
        { users: { pending: 49, validation: 0, total: 49, registrations: 0 } },
      ),
    ).toBe(true);
  });

  it('hides it where nobody may register and nobody waits, or the counts are not in yet', () => {
    expect(
      showsPendingCollaborators(
        { userSubscription: false },
        { users: { pending: 0, validation: 0, total: 0, registrations: 0 } },
      ),
    ).toBe(false);
    expect(showsPendingCollaborators({ userSubscription: false }, {})).toBe(false);
    expect(showsPendingCollaborators(undefined, undefined)).toBe(false);
  });
});
