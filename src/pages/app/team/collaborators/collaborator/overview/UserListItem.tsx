import { RandstadIcon, TempoTeamIcon, UpdateProIcon } from '@/components/custom-icons';
import { useAppState } from '@/hooks/use-app-state';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';
import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { getInterimProvider } from '@/utils';
import { Avatar, List } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import NissWarning from '../../components/NissWarning';

interface Props {
  className?: string;
  user?: IUser;
  onClick?: () => void;
  currentTab?: string;
}

const UserListItem: React.FC<Props> = ({ className, user, onClick, currentTab }) => {
  const history = useHistory();
  const { t } = useTranslation(undefined, { useSuspense: true });
  const { activeDepartment, features } = useAppState();
  const interimProvider = getInterimProvider(features);

  if (user) {
    return (
      <List.Item
        className={className}
        onClick={() => {
          history.push(`/app/team/collaborators/${user.recordId}/${currentTab}`);
        }}
      >
        <List.Item.Meta
          avatar={<Avatar src={user.picture}>{user?.initials}</Avatar>}
          title={
            <>
              <span>{user.displayName}</span>
              {user.ay_sync && <i className="icon-ay_icon" style={{ color: colors.ayBrand }} />}
              {user.update_pro_sync && activeDepartment?.up_core && <UpdateProIcon width={'14px'} style={{ marginLeft: '5px' }} />}
              {user.randstad_sync && interimProvider === 'randstad' && <RandstadIcon width={'14px'} height={'14px'} style={{ marginLeft: '5px' }} />}
              {user.randstad_sync && interimProvider === 'tempoteam' && <TempoTeamIcon width={'14px'} height={'14px'} style={{ marginLeft: '5px' }} />}
              {user.hrPartnerConnected && (
                <i className="icon-securex" style={{ color: colors.bluePastel, marginLeft: 5 }} />
              )}
              <ManagedAgencyBadges agencies={user.managedAgencies} size={14} />
              {!user.validNiss && <NissWarning user={user} />}
            </>
          }
          description={user.category?.name}
        />
      </List.Item>
    );
  } else {
    return (
      <List.Item className={`${className} new`} onClick={onClick}>
        <List.Item.Meta avatar={<Avatar>+</Avatar>} title={t('USERS.CREATE_USER')} />
      </List.Item>
    );
  }
};

export default styled(UserListItem)`
  padding: 10px 20px;
  cursor: pointer;
  border-radius: 8px;

  &:hover {
    background: ${colors.blueExtraLight};
  }

  .ant-list-item-meta {
    display: flex;
    align-items: center;
    .ant-list-item-meta-title {
      margin: 0;
      display: flex;
      align-items: center;
    }
    .ant-list-item-meta-description {
      font-size: 12px;
    }
  }

  &.new {
    .ant-avatar {
      background: ${colors.green};
    }
    .ant-list-item-meta {
      .ant-list-item-meta-title {
        color: ${colors.green};
        font-weight: bold;
      }
    }
  }
`;
