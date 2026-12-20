import colors from '@/styles/colors';
import { IUserWithInfos } from '@/types/user.model';
import { isManagedByAgency, minutesToHours } from '@/utils';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import StartReview from '@/pages/app/components/StartReview';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';
import {useAppState} from "@/hooks/use-app-state";

interface Props {
  className?: string;
  displayName?: boolean;
  user: IUserWithInfos;
}

const UserSelectInfos: React.FC<Props> = ({ className, user, displayName }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  // An interim worker has no weekly/quarterly contract with this client, so
  // only the planned total is meaningful — no max, no over-quota colouring.
  const isAgencyWorker = isManagedByAgency(user);

  return (
    <div className={`${className} select-user-option`}>
      {displayName && (
        <div className="displayName">
          {/* Mark an interim worker before the name. */}
          <ManagedAgencyBadges agencies={user.managedAgencies} size={14} style={{ marginLeft: 0 }} />
          <span>{user.displayName}</span>
        </div>
      )}
      <div className="infos">
        {!!user?.constraints?.message?.length && (
          <span>
            {t(`SCHEDULE.CONSTRAINTS.${user?.constraints?.message[0]?.title}_SHORT`, {
              defaultValue: user?.constraints?.message[0]?.title,
            })}
          </span>
        )}
        {(!!user.totalWeekMinutes || (!isAgencyWorker && !!user.maxWeekMinutes)) && (
          <span
            style={{
              backgroundColor:
                !isAgencyWorker &&
                user.maxWeekMinutes &&
                user.totalWeekMinutes &&
                user.totalWeekMinutes > user.maxWeekMinutes
                  ? colors.red
                  : colors.green,
            }}
          >
            {minutesToHours(user.totalWeekMinutes || 0)}
            {!isAgencyWorker && user.maxWeekMinutes ? `/${minutesToHours(user.maxWeekMinutes)}` : ''}h
          </span>
        )}
        {!isAgencyWorker && (!!user.totalTrimesterMinutes || !!user.maxTrimesterMinutes) && (
          <span
            style={{
              backgroundColor:
                user.maxTrimesterMinutes &&
                user.totalTrimesterMinutes &&
                user.totalTrimesterMinutes > user.maxTrimesterMinutes
                  ? colors.red
                  : colors.green,
            }}
          >
            {minutesToHours(user.totalTrimesterMinutes || 0)}
            {user.maxTrimesterMinutes ? `/${user.maxTrimesterMinutes}` : ''}m
          </span>
        )}
        {activeDepartment?.params?.ranking_enabled && (
          <StartReview size={8} allowChange={false} value={user.ranking} />
        )}
      </div>
    </div>
  );
};

export default styled(UserSelectInfos)`
  display: flex;
  justify-content: space-between;
  align-items: center;

  .displayName {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;

    > span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .infos {
    display: flex;
    align-items: center;
    transition: opacity 0.3s;

    span {
      height: fit-content;
      background-color: ${colors.bluePastel};
      color: white;
      line-height: 25px;
      border-radius: 3px;
      margin-left: 4px;
      padding: 1px 5px;

      &:last-of-type {
        margin-right: 15px;
      }
    }
  }
`;
