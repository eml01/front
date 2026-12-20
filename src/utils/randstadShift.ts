import { Features } from '@/types/features-context.model';
import { IShift } from '@/types/shift.model';
import { IUser } from '@/types/user.model';
import { isInterimEnabled } from '@/utils';

type LinkableUser = Pick<IUser, 'recordId' | 'randstad_sync'>;

/**
 * A shift is planned through Randstad (or Tempo-Team) when it carries a Randstad
 * location or its assignee is linked to a Randstad talent. Callers pass the account's
 * loaded user lists (`[...users, ...inactiveUsers]` from AppContext): `randstad_sync`
 * only rides on those, not on the schedule's embedded users.
 */
export const isRandstadShift = (
  shift: Pick<IShift, 'randstadLocation' | 'userRecordId'>,
  features: Features,
  users: LinkableUser[],
): boolean => {
  if (!isInterimEnabled(features)) {
    return false;
  }

  if (shift.randstadLocation) {
    return true;
  }

  return !!shift.userRecordId && users.some((user) => user.recordId === shift.userRecordId && !!user.randstad_sync);
};

export const isRandstadPublishedShift = (
  shift: Pick<IShift, 'randstadLocation' | 'userRecordId' | 'approved'>,
  features: Features,
  users: LinkableUser[],
): boolean => !!shift.approved && isRandstadShift(shift, features, users);
