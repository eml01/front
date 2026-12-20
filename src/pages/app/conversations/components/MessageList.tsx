import { useAppState } from '@/hooks/use-app-state';
import { ConversationMember, ConversationMessage } from '@/types/conversations';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import moment from 'moment';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import MessageItem from './MessageItem';

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  border-bottom: 1px solid #e8e8e8;
`;

const DateGroup = styled.div``;

const DateHeader = styled.div`
  position: sticky;
  top: 0;
  z-index: 1;
  text-align: center;
  margin: 8px 0 12px;
  font-size: 12px;
  color: #666;
  padding: 4px 12px;
  background-color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  justify-self: center;
  border-radius: 8px;
`;

const NewDivider = styled.div`
  display: flex;
  align-items: center;
  margin: 16px 0;
  color: #52c41a;
  font-size: 12px;
  font-weight: 600;

  &::before,
  &::after {
    content: '';
    flex: 1;
    border-bottom: 2px solid #52c41a;
  }

  &::before {
    margin-right: 10px;
  }

  &::after {
    margin-left: 10px;
  }
`;

const SystemMessage = styled.div`
  text-align: center;
  padding: 4px 0;
  margin: 8px 0;
  font-size: 11px;
  color: #bfbfbf;
  font-style: italic;
  font-weight: 400;

  .time {
    font-size: 10px;
    color: #d9d9d9;
    margin-left: 4px;
  }
`;

interface MessageListProps {
  conversationId: string;
  messages: ConversationMessage[];
  members: ConversationMember[];
  currentUserId?: string;
  onDeleteMessage: (messageId: string) => void;
}

const MessageList: React.FC<MessageListProps> = ({ conversationId, messages, members, currentUserId, onDeleteMessage }) => {
  const { activeDepartment } = useAppState();
  const { t } = useTranslation();

  // Helper to get member by conversation_member_id
  const getMemberByConversationMemberId = (conversation_member_id: string) => {
    return members.find((m) => m.id === conversation_member_id);
  };

  // Helper to determine if the message is sent by the current user
  const isOwnMessage = (msg: ConversationMessage) => {
    const member = getMemberByConversationMemberId(msg.conversation_member_id);
    return member?.main_id === currentUserId;
  };

  // Format member names: "X", "X and Y", "X, Y and Z"
  const formatMemberNames = (names: string[]): string => {
    if (names.length === 0) return '';
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} ${t('GLOBAL.AND').toLowerCase()} ${names[1]}`;
    const lastMember = names[names.length - 1];
    const otherMembers = names.slice(0, -1).join(', ');
    return `${otherMembers} ${t('GLOBAL.AND').toLowerCase()} ${lastMember}`;
  };

  // Helper to render system message content
  const renderSystemMessage = (msg: ConversationMessage) => {
    if (!msg.metadata) return null;

    const time = convertUtcToTimezoneDateAndTime(msg.created_at, activeDepartment, 'HH:mm');

    switch (msg.metadata.event_type) {
      case 'conversation_renamed':
        if (!msg.metadata.old_name && msg.metadata.new_name) {
          // First time naming the conversation
          return (
            <>
              {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.SET_NAME_TO')} "{msg.metadata.new_name}"
              <span className="time">{time}</span>
            </>
          );
        }
        if (msg.metadata.old_name && !msg.metadata.new_name) {
          // Removing/clearing the conversation name
          return (
            <>
              {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.REMOVED_NAME')} "{msg.metadata.old_name}"
              <span className="time">{time}</span>
            </>
          );
        }
        return (
          <>
            {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.RENAMED_FROM')} "{msg.metadata.old_name}"{' '}
            {t('CONVERSATIONS.SYSTEM_MESSAGES.TO')} "{msg.metadata.new_name}"<span className="time">{time}</span>
          </>
        );
      case 'member_added':
        // Handle both single member and multiple members
        const addedNames = msg.metadata.member_names || (msg.metadata.member_name ? [msg.metadata.member_name] : []);
        const formattedAddedNames = formatMemberNames(addedNames);
        return (
          <>
            {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.ADDED')} {formattedAddedNames}{' '}
            {t('CONVERSATIONS.SYSTEM_MESSAGES.TO_THE_CONVERSATION')}
            <span className="time">{time}</span>
          </>
        );
      case 'member_removed':
        return (
          <>
            {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.REMOVED')} {msg.metadata.member_name}{' '}
            {t('CONVERSATIONS.SYSTEM_MESSAGES.FROM_THE_CONVERSATION')}
            <span className="time">{time}</span>
          </>
        );
      case 'member_left':
        return (
          <>
            {msg.metadata.actor_name} {t('CONVERSATIONS.SYSTEM_MESSAGES.LEFT')}{' '}
            <span className="time">{time}</span>
          </>
        );
      default:
        return null;
    }
  };

  // Find the index of the first unread message that's not from the current user
  const firstUnreadIndex = useMemo(() => {
    return messages.findIndex((m) => {
      if (m.is_read) return false;
      // Exclude current user's own messages from showing "new" divider
      const member = getMemberByConversationMemberId(m.conversation_member_id);
      return member?.main_id !== currentUserId;
    });
  }, [messages, currentUserId]);

  const groups = useMemo(() => {
    const grouped = new Map<string, { label: string; date: Date; items: ConversationMessage[] }>();
    messages.forEach((m) => {
      // Use moment to parse and format the date
      const d = moment(m.created_at);
      const key = d.format('YYYY-MM-DD');
      // Label: "Today", "Yesterday", or formatted date
      let label = '';
      if (d.isSame(moment(), 'day')) {
        label = t('CONVERSATIONS.TIME.TODAY');
      } else if (d.isSame(moment().subtract(1, 'day'), 'day')) {
        label = t('CONVERSATIONS.TIME.YESTERDAY');
      } else {
        label = d.format('LL');
      }
      if (!grouped.has(key)) grouped.set(key, { label, date: d.toDate(), items: [] });
      grouped.get(key)!.items.push(m);
    });
    return Array.from(grouped.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [messages, t]);

  return (
    <MessagesContainer>
      {messages.length === 0 && <div>{t('CONVERSATIONS.MESSAGES.NO_MESSAGES')}</div>}
      {groups.map((group) => {
        let messagesProcessed = 0;
        // Count messages from previous groups
        const previousGroupsCount = groups.slice(0, groups.indexOf(group)).reduce((acc, g) => acc + g.items.length, 0);

        return (
          <DateGroup key={group.label}>
            <DateHeader>{group.label}</DateHeader>
            {group.items.map((msg, idx) => {
              const currentGlobalIndex = previousGroupsCount + idx;
              const shouldShowNewDivider = firstUnreadIndex !== -1 && currentGlobalIndex === firstUnreadIndex;
              const member = getMemberByConversationMemberId(msg.conversation_member_id);
              const own = isOwnMessage(msg);
              const prev = idx > 0 ? group.items[idx - 1] : undefined;
              const isFirstOfSender = !prev || prev.conversation_member_id !== msg.conversation_member_id;

              return (
                <React.Fragment key={msg.id}>
                  {shouldShowNewDivider && msg.type !== 'system' && (
                    <NewDivider>{t('CONVERSATIONS.MESSAGES.NEW')}</NewDivider>
                  )}
                  {msg.type === 'system' ? (
                    <SystemMessage>{renderSystemMessage(msg)}</SystemMessage>
                  ) : (
                    <MessageItem
                      conversationId={conversationId}
                      message={msg}
                      member={member}
                      isOwn={own}
                      onDeleteMessage={onDeleteMessage}
                      showHeader={isFirstOfSender}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </DateGroup>
        );
      })}
    </MessagesContainer>
  );
};

export default MessageList;
