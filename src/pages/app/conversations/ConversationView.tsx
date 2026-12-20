import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { Conversation, ConversationMessage, ConversationMessagesPage } from '@/types/conversations';
import { handleError } from '@/utils';
import { convertEmoticonsToEmoji } from '@/utils/messageParser';
import { Form, Modal, Spin } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useConversationContext } from './ConversationContext';
import { ConversationHeader, MessageForm, MessageList, TypingIndicator } from './components';

interface Props {
  className?: string;
  conversation: Conversation;
}

const ConversationViewContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
`;

const MessageFormContainer = styled.div`
  flex-shrink: 0;
`;

const ConversationView: React.FC<Props> = ({ className, conversation }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const { userDetails } = useAuthState();
  const {
    addMessageToConversation,
    prependMessagesToConversation,
    getConversation,
    updateMessageInConversation,
    removeMessageFromConversation,
    updateConversation,
    markConversationMessagesAsRead,
  } = useConversationContext();
  const [form] = Form.useForm();
  const [sending, setSending] = useState<boolean>(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState<boolean>(false);
  const loadingOlderMessagesRef = useRef<boolean>(false);
  const preventAutoScrollRef = useRef<boolean>(false);
  const markedAsReadRef = useRef<string | null>(null);

  // Get the latest conversation data from context
  const currentConversation = getConversation(conversation.id) || conversation;
  const messages = currentConversation.messages || [];

  // Mark messages as read when viewing conversation
  const markMessagesAsRead = useCallback(
    async (conversationId: string) => {
      // Avoid marking as read multiple times for the same conversation
      if (markedAsReadRef.current === conversationId) return;

      markedAsReadRef.current = conversationId;

      try {
        // Instantly update the unread count to 0 in the conversation list
        // This removes the green badge immediately when opening the conversation
        updateConversation(conversationId, { unread_count: 0 });

        await apiV3(`v3/conversations/${conversationId}/messages/mark-as-read`, {
          method: 'POST',
        });
        // Don't update message is_read status - keep the "New" divider visible
        // The messages are marked as read in the backend, but the UI will
        // continue to show them as unread until the user navigates away
        // This way users can see which messages were new when they opened the conversation
      } catch (error) {
        // Silent fail - not critical
        console.error('Failed to mark messages as read:', error);
      }
    },
    [updateConversation],
  );

  useEffect(() => {
    const previousConversationId = markedAsReadRef.current;

    // When switching to a new conversation
    if (markedAsReadRef.current !== conversation.id) {
      // Mark previous conversation's messages as read (removes "New" divider)
      if (previousConversationId) {
        markConversationMessagesAsRead(previousConversationId);
      }

      // Mark new conversation's unread count as 0 (but keep "New" divider)
      markedAsReadRef.current = null;
      markMessagesAsRead(conversation.id);
    }

    // Cleanup: mark messages as read when leaving the component
    return () => {
      if (markedAsReadRef.current) {
        markConversationMessagesAsRead(markedAsReadRef.current);
      }
    };
  }, [conversation.id, markMessagesAsRead, markConversationMessagesAsRead]);

  useEffect(() => {
    loadingOlderMessagesRef.current = false;
    preventAutoScrollRef.current = false;
    setLoadingOlderMessages(false);
  }, [conversation.id]);

  // Scroll to bottom when messages change
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || preventAutoScrollRef.current) {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
      }
    }, 50);

    return () => window.clearTimeout(timeout);
  }, [messages]);

  const onFinish = async (values: { message: string }) => {
    if (!values.message?.trim()) return;

    const currentMember = currentConversation.members.find((m) => m.main_id === userDetails?.id);
    if (!currentMember) return;

    // Convert emoticons to emojis before sending
    const convertedContent = convertEmoticonsToEmoji(values.message.trim());

    const tempMessageId = `temp-${Date.now()}-${Math.random()}`;
    const optimisticMessage: ConversationMessage = {
      id: tempMessageId,
      conversation_id: conversation.id,
      conversation_member_id: currentMember.id,
      type: 'text',
      content: convertedContent,
      metadata: null,
      attachments: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted: false,
      is_read: true,
    };

    addMessageToConversation(conversation.id, optimisticMessage);
    form.resetFields();
    setSending(true);

    try {
      await apiV3<ConversationMessage>(`v3/conversations/${conversation.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: convertedContent }),
      });
      // Don't remove optimistic message - it will be replaced by push event
    } catch (error) {
      removeMessageFromConversation(conversation.id, tempMessageId);
      handleError(error);
    } finally {
      setSending(false);
    }
  };

  const handleUpload = async (file: File) => {
    try {
      setAttachments((prev) => [...prev, file]);
    } catch (error) {
      handleError(error);
    }
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const loadOlderMessages = useCallback(async () => {
    const pagination = currentConversation.messages_pagination;

    if (!pagination?.has_more || loadingOlderMessagesRef.current) {
      return;
    }

    if (!pagination.next_cursor) {
      return;
    }

    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }

    loadingOlderMessagesRef.current = true;
    setLoadingOlderMessages(true);
    preventAutoScrollRef.current = true;

    const previousScrollHeight = container.scrollHeight;
    const previousScrollTop = container.scrollTop;

    try {
      const { response } = await apiV3<ConversationMessagesPage>(
        `v3/conversations/${conversation.id}/messages?cursor=${encodeURIComponent(pagination.next_cursor)}&limit=20`,
      );

      prependMessagesToConversation(conversation.id, response.messages, {
        has_more: response.has_more,
        next_cursor: response.next_cursor,
      });

      window.setTimeout(() => {
        const updatedContainer = messagesContainerRef.current;
        if (updatedContainer) {
          const newScrollHeight = updatedContainer.scrollHeight;
          updatedContainer.scrollTop = newScrollHeight - previousScrollHeight + previousScrollTop;
        }
        preventAutoScrollRef.current = false;
      }, 50);
    } catch (error) {
      handleError(error);
      preventAutoScrollRef.current = false;
    } finally {
      setLoadingOlderMessages(false);
      loadingOlderMessagesRef.current = false;
    }
  }, [conversation.id, currentConversation.messages_pagination, prependMessagesToConversation]);

  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }

    if (container.scrollTop <= 150) {
      loadOlderMessages();
    }
  }, [loadOlderMessages]);

  const onDeleteMessage = async (messageId: string) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('CONVERSATIONS.MESSAGES.DELETE_MESSAGE'),
      content: t('CONVERSATIONS.MESSAGES.DELETE_MESSAGE_CONFIRM'),
      okText: t('GLOBAL.DELETE'),
      okType: 'danger',
      cancelText: t('GLOBAL.CANCEL'),
      onOk: async () => {
        try {
          // Refresh messages to reflect soft-deleted content
          // Backend returns deleted message id; update state locally
          const { response } = await apiV3<{ id: string }>(
            `v3/conversations/${conversation.id}/messages/${messageId}`,
            { method: 'DELETE' },
          );
          updateMessageInConversation(conversation.id, response.id, {
            deleted: true,
          });
        } catch (error) {
          handleError(error);
        }
      },
    });
  };

  const sendMessageWithAttachments = async (values: { message: string }, audioBlob?: Blob) => {
    // Check if we need to send with attachments or audio
    const hasAudio = !!audioBlob;
    const hasAttachments = attachments.length > 0;
    const hasMessage = !!values.message?.trim();

    // If no attachments, no audio, and no message, do nothing
    if (!hasAttachments && !hasAudio && !hasMessage) return;

    // If no attachments and no audio, send text only
    if (!hasAttachments && !hasAudio) return onFinish(values);

    const currentMember = currentConversation.members.find((m) => m.main_id === userDetails?.id);
    if (!currentMember) return;

    // Only show optimistic message if there's text content
    let tempMessageId: string | null = null;
    if (hasMessage) {
      tempMessageId = `temp-${Date.now()}-${Math.random()}`;
      const optimisticMessage: ConversationMessage = {
        id: tempMessageId,
        conversation_id: conversation.id,
        conversation_member_id: currentMember.id,
        type: 'text',
        content: values.message?.trim() || '',
        metadata: null,
        attachments: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deleted: false,
        is_read: true,
      };
      addMessageToConversation(conversation.id, optimisticMessage);
    }

    const previousAttachments = [...attachments];
    setAttachments([]);
    form.resetFields();
    setSending(true);

    try {
      const formData = new FormData();
      // Convert emoticons before sending
      if (hasMessage) {
        const convertedContent = convertEmoticonsToEmoji(values.message.trim());
        formData.append('content', convertedContent);
      }
      previousAttachments.forEach((file) => formData.append('attachments[]', file));

      // Add audio if present
      if (hasAudio) {
        const audioFile = new File([audioBlob], `voice-${Date.now()}.webm`, {
          type: 'audio/webm',
        });
        formData.append('attachments[]', audioFile);
      }

      await apiV3<ConversationMessage>(`v3/conversations/${conversation.id}/messages`, {
        method: 'POST',
        body: formData as any,
        headers: {},
      });
      // Don't remove optimistic message - it will be replaced by push event
    } catch (error) {
      if (tempMessageId) {
        removeMessageFromConversation(conversation.id, tempMessageId);
      }
      setAttachments(previousAttachments);
      handleError(error);
    } finally {
      setSending(false);
      // Auto-focus will be handled by MessageForm's handleSubmitWithAudio
    }
  };

  return (
    <ConversationViewContainer className={className}>
      <ConversationHeader conversation={currentConversation} />
      <MessagesContainer>
        <div ref={messagesContainerRef} style={{ flex: 1, overflow: 'auto' }} onScroll={handleScroll}>
          {loadingOlderMessages && (
            <div style={{ padding: '8px 0', textAlign: 'center' }}>
              <Spin size="small" />
            </div>
          )}
          <MessageList
            conversationId={conversation.id}
            messages={messages}
            members={currentConversation.members}
            currentUserId={userDetails?.id}
            onDeleteMessage={onDeleteMessage}
          />
        </div>
        <TypingIndicator conversationId={conversation.id} />
        <MessageFormContainer>
          <MessageForm
            form={form}
            sending={sending}
            uploading={uploading}
            attachments={attachments}
            conversationId={conversation.id}
            onFinish={(values, audioBlob) => sendMessageWithAttachments(values, audioBlob)}
            onUpload={handleUpload}
            onRemoveAttachment={removeAttachment}
          />
        </MessageFormContainer>
      </MessagesContainer>
    </ConversationViewContainer>
  );
};

export default ConversationView;
