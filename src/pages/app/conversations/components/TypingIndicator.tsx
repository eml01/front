import { useAuthState } from '@/hooks/use-auth-state';
import { ConversationMember } from '@/types/conversations';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useConversationContext } from '../ConversationContext';

const TypingContainer = styled.div`
  padding: 8px 20px;
  font-style: italic;
  color: #8c8c8c;
  font-size: 12px;
  min-height: 20px;
`;

interface TypingIndicatorProps {
  conversationId: string;
}

const TypingIndicator: React.FC<TypingIndicatorProps> = ({ conversationId }) => {
  const { t } = useTranslation();
  const { typingUsers, onlineMembers, getConversation } = useConversationContext();
  const { userDetails } = useAuthState();
  const conversation = getConversation(conversationId);

  const typingUserIds = typingUsers.get(conversationId) || new Set();
  const onlineMembersList = onlineMembers.get(conversationId) || [];

  if (!conversation) return <TypingContainer />;

  // Filter out current user and get typing user names
  const typingUsersList = Array.from(typingUserIds)
    .filter((userId) => userId !== userDetails?.id)
    .map((userId) => {
      const member = conversation.members
        .filter((member) => onlineMembersList.some((onlineMember: any) => onlineMember.id === member.main_id))
        .find((m: ConversationMember) => m.main_id === userId);

      return member?.full_name || t('CONVERSATIONS.LIST.UNKNOWN');
    });

  if (typingUsersList.length === 0) {
    return <TypingContainer />;
  }

  const getTypingText = () => {
    if (typingUsersList.length === 1) {
      return `${typingUsersList[0]} ${t('CONVERSATIONS.TYPING.IS_TYPING')}`;
    } else if (typingUsersList.length === 2) {
      return `${typingUsersList[0]} ${t('GLOBAL.AND').toLowerCase()} ${typingUsersList[1]} ${t(
        'CONVERSATIONS.TYPING.ARE_TYPING',
      )}`;
    } else {
      return `${typingUsersList[0]} ${t('GLOBAL.AND').toLowerCase()} ${typingUsersList.length - 1} ${t(
        'CONVERSATIONS.TYPING.PEOPLE_TYPING',
      )}`;
    }
  };

  return <TypingContainer>{getTypingText()}</TypingContainer>;
};

export default TypingIndicator;
