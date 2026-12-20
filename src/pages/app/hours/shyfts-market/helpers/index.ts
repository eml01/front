import { getBadges } from '../api';
import { client } from '@/ReactQueryProvider';
import { IHeaderBadges } from '@/types/header-badges.model';

export const refetchBadges = (
  onSuccess: (data: IHeaderBadges) => void,
  activeDepartmentId?: string,
  activeSection?: string,
) => {
  client
    .fetchQuery({
      queryKey: ['get-users', activeDepartmentId, activeSection],
      queryFn: () => getBadges(activeSection),
    })
    .then((data) => {
      onSuccess(data);
    });
};
