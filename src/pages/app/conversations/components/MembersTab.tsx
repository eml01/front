import { ConversationMember } from '@/types/conversations';
import { Button, Divider } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useConversationContext } from '../ConversationContext';
import MemberItem from './MemberItem';

const HeaderWithAdd = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const SectionTitle = styled.h4`
  margin: 16px 0 8px 0;
  color: #273140;
  font-size: 14px;
  font-weight: 600;
`;

const OfflineMember = styled.div`
  opacity: 0.6;
`;

interface MembersTabProps {
  members: ConversationMember[];
  currentUserId?: string;
  conversationId: string;
  onAddMember: () => void;
  onViewProfile: (member: ConversationMember) => void;
  onStartPrivateConversation: (member: ConversationMember) => void;
  onRemoveMember: (member: ConversationMember) => void;
}

const MembersTab: React.FC<MembersTabProps> = ({
  members,
  currentUserId,
  conversationId,
  onAddMember,
  onViewProfile,
  onStartPrivateConversation,
  onRemoveMember,
}) => {
  const { t } = useTranslation();
  const { onlineMembers } = useConversationContext();
  const onlineMembersList = onlineMembers.get(conversationId) || [];
  const onlineMemberIds = new Set(onlineMembersList.map((member: any) => String(member.id)));

  const onlineMembersFiltered = members.filter((member) => onlineMemberIds.has(member.main_id));
  const offlineMembersFiltered = members.filter((member) => !onlineMemberIds.has(member.main_id));

  const renderMemberItem = (member: ConversationMember, isOnline: boolean) => {
    const MemberWrapper = isOnline ? React.Fragment : OfflineMember;
    return (
      <MemberWrapper key={member.id}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <MemberItem
            member={member}
            currentUserId={currentUserId}
            onViewProfile={onViewProfile}
            onStartPrivateConversation={onStartPrivateConversation}
            onRemoveMember={onRemoveMember}
            isOnline={isOnline}
          />
        </div>
      </MemberWrapper>
    );
  };

  return (
    <div>
      <HeaderWithAdd>
        <Button type="primary" block onClick={onAddMember}>
          {t('CONVERSATIONS.MEMBERS.ADD_MEMBERS')}
        </Button>
      </HeaderWithAdd>

      {onlineMembersFiltered.length > 0 && (
        <>
          <SectionTitle>
            {t('CONVERSATIONS.MEMBERS.ONLINE')} ({onlineMembersFiltered.length})
          </SectionTitle>
          {onlineMembersFiltered.map((member) => renderMemberItem(member, true))}
        </>
      )}

      {offlineMembersFiltered.length > 0 && (
        <>
          {onlineMembersFiltered.length > 0 && <Divider style={{ margin: '16px 0' }} />}
          <SectionTitle>
            {t('CONVERSATIONS.MEMBERS.OFFLINE')} ({offlineMembersFiltered.length})
          </SectionTitle>
          {offlineMembersFiltered.map((member) => renderMemberItem(member, false))}
        </>
      )}
    </div>
  );
};

export default MembersTab;
