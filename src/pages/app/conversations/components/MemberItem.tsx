import { useAppState } from '@/hooks/use-app-state';
import { Avatar, Button, Dropdown, Menu } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { MemberItemProps } from './types';

const MemberItemContainer = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  padding: 8px;
  border-radius: 6px;
  transition: background-color 0.2s;

  &:hover {
    background-color: #f5f5f5;
  }
`;

const MemberInfo = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  cursor: pointer;
`;

const MemberName = styled.span`
  margin-left: 10px;
  font-weight: 500;
`;

const AvatarWrapper = styled.div`
  position: relative;
  display: inline-block;
`;

const OnlineIndicator = styled.div`
  width: 8px;
  height: 8px;
  background-color: #52c41a;
  border-radius: 50%;
  position: absolute;
  right: 2px;
  bottom: 0;
`;

const MemberItem: React.FC<MemberItemProps> = ({
  member,
  currentUserId,
  onViewProfile,
  onStartPrivateConversation,
  onRemoveMember,
  isOnline,
}) => {
  const { t } = useTranslation();
  const { users } = useAppState();

  const memberInDepartment = users.some((user) => user.recordId == member.ressource_record_id);
  const currentUser = member.main_id == currentUserId;

  const getMemberMenu = () => (
    <Menu>
      {memberInDepartment && (
        <Menu.Item key="view-profile" onClick={() => onViewProfile(member)}>
          {t('CONVERSATIONS.MEMBERS.VIEW_PROFILE')}
        </Menu.Item>
      )}
      {memberInDepartment && !currentUser && (
        <Menu.Item key="private-conversation" onClick={() => onStartPrivateConversation(member)}>
          {t('CONVERSATIONS.MEMBERS.START_PRIVATE_CONVERSATION')}
        </Menu.Item>
      )}
      {!currentUser && (
        <Menu.Item key="remove" danger onClick={() => onRemoveMember(member)}>
          {t('CONVERSATIONS.MEMBERS.REMOVE_MEMBER')}
        </Menu.Item>
      )}
    </Menu>
  );

  return (
    <MemberItemContainer>
      <MemberInfo>
        <AvatarWrapper>
          <Avatar src={member.avatar} size="small" />
          {isOnline && <OnlineIndicator />}
        </AvatarWrapper>
        <MemberName>{member.full_name}</MemberName>
      </MemberInfo>
      {(!currentUser || memberInDepartment) && (
        <Dropdown overlay={getMemberMenu()} trigger={['click']}>
          <Button type="text" icon={<i className="icon-ellipsis" />} size="small" style={{ color: '#666' }} />
        </Dropdown>
      )}
    </MemberItemContainer>
  );
};

export default MemberItem;
