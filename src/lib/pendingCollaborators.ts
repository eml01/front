import { IDepartment } from '@/types/department.model';
import { IHeaderBadges } from '@/types/header-badges.model';

/**
 * Whether the department shows its list of people awaiting validation: where
 * people may register themselves (its self-registration switch), or as soon as
 * somebody waits. A payroll import (EasyOnline) adds people pending approval
 * even where nobody may register themselves.
 */
export const showsPendingCollaborators = (
  department: Pick<IDepartment, 'userSubscription'> | null | undefined,
  badges: IHeaderBadges | null | undefined,
): boolean => !!department?.userSubscription || (badges?.users?.pending ?? 0) > 0;
