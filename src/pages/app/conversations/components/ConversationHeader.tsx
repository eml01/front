import { useAuthState } from '@/hooks/use-auth-state';
import { Conversation } from '@/types/conversations';
import { Avatar } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useConversationContext } from '../ConversationContext';

const ConversationHeaderContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e8e8e8;
  background: #fff;
  min-height: 60px;
`;

const ConversationInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const AvatarsContainer = styled.div<{ $hasPicture: boolean }>`
  display: flex;
  align-items: center;
  position: relative;
  /* Overlap avatars a bit */
  > .ant-avatar {
    margin-left: ${({ $hasPicture }) => ($hasPicture ? 0 : '-15px')};
    box-shadow: 0 0 0 1px #fff inset;
  }
  > .ant-avatar:first-child {
    margin-left: 0;
  }
  .extra-avatar {
    font-size: 12px;
    min-width: 24px !important;
    height: 24px !important;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-left: -10px;
    border: 1px solid #fff;
    box-shadow: 0 0 0 1px #e8e8e8;
    background-color: #f0f0f0;
    color: #666;
  }
`;

const ConversationTitle = styled.div`
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: #273140;
  }

  p {
    margin: 0;
    font-size: 12px;
    color: #8c8c8c;
  }
`;

interface ConversationHeaderProps {
  conversation: Conversation;
}

const ConversationHeader: React.FC<ConversationHeaderProps> = ({ conversation }) => {
  const { t } = useTranslation();
  const { userDetails } = useAuthState();
  const { onlineMembers } = useConversationContext();

  const members = conversation.members.filter((member) => member.main_id !== userDetails?.id);

  // Display logic: show first 2 members' full names, then "+X member(s)"
  const getMemberNamesDisplay = () => {
    if (members.length === 0) return '';
    if (members.length === 1) {
      return members[0].full_name.trim() === '' ? members[0].email : members[0].full_name;
    }
    if (members.length === 2) {
      const name1 = members[0].full_name.trim() === '' ? members[0].email : members[0].full_name;
      const name2 = members[1].full_name.trim() === '' ? members[1].email : members[1].full_name;
      return `${name1}, ${name2}`;
    }
    // More than 2 members (include logged-in user in count)
    const name1 = members[0].full_name.trim() === '' ? members[0].email : members[0].full_name;
    const name2 = members[1].full_name.trim() === '' ? members[1].email : members[1].full_name;
    // Calculate: total others (members.length) - 2 names shown + 1 logged-in user
    const extraCount = members.length - 2 + 1; // members.length - 1
    const memberWord = extraCount === 1 ? t('CONVERSATIONS.MEMBER') : t('CONVERSATIONS.MEMBERS_COUNT');
    return `${name1}, ${name2} +${extraCount} ${memberWord.toLowerCase()}`;
  };

  const memberNames = getMemberNamesDisplay();

  const onlineMembersList = onlineMembers.get(conversation.id) || [];
  const onlineCount = onlineMembersList.length;

  // Avatar display logic: show up to 2 avatars, then "+N" if more
  const maxAvatars = 2;
  const visibleMembers = members.slice(0, maxAvatars);
  const extraCount = conversation.members.length - maxAvatars;
  const hasPicture = Boolean(conversation.picture);

  return (
    <ConversationHeaderContainer>
      <ConversationInfo>
        <AvatarsContainer $hasPicture={hasPicture}>
          {hasPicture ? (
            <Avatar src={conversation.picture} size={40} />
          ) : (
            <>
              {visibleMembers.map((member, idx) => (
                <Avatar key={member.id} src={member.avatar} style={{ zIndex: maxAvatars - idx }}>
                  {member.initials}
                </Avatar>
              ))}
              {extraCount > 0 && (
                <Avatar className="extra-avatar" size="small">
                  +{extraCount}
                </Avatar>
              )}
            </>
          )}
        </AvatarsContainer>
        <ConversationTitle>
          <h3>{conversation.name ? conversation.name : memberNames}</h3>
          <p>
            {onlineCount} {t('CONVERSATIONS.MEMBERS.ONLINE').toLowerCase()}
          </p>
        </ConversationTitle>
      </ConversationInfo>
    </ConversationHeaderContainer>
  );
};

export default ConversationHeader;
