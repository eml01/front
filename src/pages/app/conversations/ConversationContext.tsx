import { useAuthState } from '@/hooks/use-auth-state';
import {
  Conversation,
  ConversationMessage,
  ConversationMessageAttachment,
  ConversationMessagesPagination,
} from '@/types/conversations';
import React, { createContext, useCallback, useContext, useState } from 'react';

interface ConversationContextType {
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  addMessageToConversation: (conversationId: string, message: ConversationMessage) => void;
  prependMessagesToConversation: (
    conversationId: string,
    messages: ConversationMessage[],
    pagination?: ConversationMessagesPagination,
  ) => void;
  removeMessageFromConversation: (conversationId: string, messageId: string) => void;
  updateMessageInConversation: (
    conversationId: string,
    messageId: string,
    updates: Partial<ConversationMessage>,
  ) => void;
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void;
  markConversationMessagesAsRead: (conversationId: string) => void;
  getConversation: (conversationId: string) => Conversation | undefined;
  onlineMembers: Map<string, any[]>;
  setOnlineMembers: React.Dispatch<React.SetStateAction<Map<string, any[]>>>;
  typingUsers: Map<string, Set<string>>;
  setTypingUsers: (typingUsers: Map<string, Set<string>>) => void;
  addTypingUser: (conversationId: string, userId: string) => void;
  removeTypingUser: (conversationId: string, userId: string) => void;
}

const ConversationContext = createContext<ConversationContextType | undefined>(undefined);

export const useConversationContext = () => {
  const context = useContext(ConversationContext);
  if (!context) {
    throw new Error('useConversationContext must be used within a ConversationProvider');
  }
  return context;
};

interface ConversationProviderProps {
  children: React.ReactNode;
}

export const ConversationProvider: React.FC<ConversationProviderProps> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [onlineMembers, setOnlineMembers] = useState<Map<string, any[]>>(new Map());
  const [typingUsers, setTypingUsers] = useState<Map<string, Set<string>>>(new Map());
  const { userDetails } = useAuthState();

  const normalizeContent = useCallback((value: string | null | undefined) => {
    if (!value) {
      return '';
    }
    return value.replace(/\r\n/g, '\n').trim();
  }, []);

  const attachmentsMatch = useCallback(
    (
      draftAttachments: ConversationMessageAttachment[] | null | undefined,
      incomingAttachments: ConversationMessageAttachment[] | null | undefined,
    ) => {
      const draftList = Array.isArray(draftAttachments) ? draftAttachments : [];
      const incomingList = Array.isArray(incomingAttachments) ? incomingAttachments : [];

      if (draftList.length !== incomingList.length) {
        return false;
      }

      if (draftList.length === 0) {
        return true;
      }

      const draftNames = draftList.map((attachment) => (attachment?.original_name ?? '').toLowerCase()).sort();
      const incomingNames = incomingList.map((attachment) => (attachment?.original_name ?? '').toLowerCase()).sort();

      return draftNames.every((name, index) => name === incomingNames[index]);
    },
    [],
  );

  const addMessageToConversation = useCallback(
    (conversationId: string, message: ConversationMessage) => {
      setConversations((prev) => {
        const updated = prev.map((conv) => {
          if (conv.id === conversationId) {
            // Find current user's member ID
            const currentMember = conv.members.find((m) => m.main_id === userDetails?.id);

            // Determine if message is read: true if it's from the current user
            const isRead = currentMember ? message.conversation_member_id === currentMember.id : false;
            const messageWithReadStatus: ConversationMessage = {
              ...message,
              is_read: message.is_read !== undefined ? message.is_read : isRead,
            };

            // System messages are never temporary, check for duplicates by ID before adding
            if (message.type === 'system') {
              // Check if this system message already exists (by ID)
              const existingMessageIndex = conv.messages.findIndex((m) => m.id === message.id);

              if (existingMessageIndex !== -1) {
                // Message already exists, update it
                const updatedMessages = [...conv.messages];
                updatedMessages[existingMessageIndex] = messageWithReadStatus;
                return {
                  ...conv,
                  messages: updatedMessages,
                };
              }

              // New system message, add it
              return {
                ...conv,
                messages: [...conv.messages, messageWithReadStatus],
              };
            }

            // Check if there's a temporary message from the same member with similar content
            const tempMessageIndex = conv.messages.findIndex(
              (m) =>
                m.id.toString().startsWith('temp-') &&
                m.conversation_member_id === message.conversation_member_id &&
                normalizeContent(m.content) === normalizeContent(message.content) &&
                attachmentsMatch(m.attachments, message.attachments) &&
                Math.abs(new Date(m.created_at).getTime() - new Date(message.created_at).getTime()) < 10000, // Within 10 seconds
            );

            if (tempMessageIndex !== -1) {
              // Replace temporary message with real one
              const updatedMessages = [...conv.messages];
              updatedMessages[tempMessageIndex] = messageWithReadStatus;
              return {
                ...conv,
                messages: updatedMessages,
              };
            }

            // No temp message found, add new message
            return {
              ...conv,
              messages: [...conv.messages, messageWithReadStatus],
            };
          }
          return conv;
        });

        // Sort by last message
        return updated.sort((a, b) => {
          const lastMessageA = a.messages.length > 0 ? a.messages[a.messages.length - 1] : null;
          const lastMessageB = b.messages.length > 0 ? b.messages[b.messages.length - 1] : null;

          if (lastMessageA && lastMessageB) {
            return new Date(lastMessageB.created_at).getTime() - new Date(lastMessageA.created_at).getTime();
          } else if (lastMessageA) {
            return -1;
          } else if (lastMessageB) {
            return 1;
          }
          return 0;
        });
      });
    },
    [attachmentsMatch, normalizeContent, userDetails],
  );

  const prependMessagesToConversation = useCallback(
    (conversationId: string, messages: ConversationMessage[], pagination?: ConversationMessagesPagination) => {
      if (messages.length === 0 && !pagination) {
        return;
      }

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) {
            return conv;
          }

          const existingIds = new Set(conv.messages.map((message) => message.id));
          const uniqueMessages = messages.filter((message) => !existingIds.has(message.id));

          if (uniqueMessages.length === 0 && !pagination) {
            return conv;
          }

          const mergedMessages = [...uniqueMessages, ...conv.messages].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
          );

          return {
            ...conv,
            messages: mergedMessages,
            messages_pagination: pagination ?? conv.messages_pagination,
          };
        }),
      );
    },
    [],
  );

  const removeMessageFromConversation = useCallback((conversationId: string, messageId: string) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.filter((m) => m.id !== messageId),
        };
      }),
    );
  }, []);

  const updateConversation = useCallback((conversationId: string, updates: Partial<Conversation>) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        // Prevent overwriting messages when updating other fields
        const { messages, ...otherUpdates } = updates;
        return { ...conv, ...otherUpdates };
      }),
    );
  }, []);

  const markConversationMessagesAsRead = useCallback((conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.map((m) => ({ ...m, is_read: true })),
        };
      }),
    );
  }, []);

  const updateMessageInConversation = useCallback(
    (conversationId: string, messageId: string, updates: Partial<ConversationMessage>) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: conv.messages.map((m) => (m.id === messageId ? { ...m, ...updates } : m)),
          };
        }),
      );
    },
    [],
  );

  const getConversation = useCallback(
    (conversationId: string) => {
      return conversations.find((conv) => conv.id === conversationId);
    },
    [conversations],
  );

  const addTypingUser = useCallback((conversationId: string, userId: string) => {
    setTypingUsers((prev) => {
      const newMap = new Map(prev);
      const currentTyping = newMap.get(conversationId) || new Set();
      currentTyping.add(userId);
      newMap.set(conversationId, currentTyping);
      return newMap;
    });
  }, []);

  const removeTypingUser = useCallback((conversationId: string, userId: string) => {
    setTypingUsers((prev) => {
      const newMap = new Map(prev);
      const currentTyping = newMap.get(conversationId) || new Set();
      currentTyping.delete(userId);
      newMap.set(conversationId, currentTyping);
      return newMap;
    });
  }, []);

  return (
    <ConversationContext.Provider
      value={{
        conversations,
        setConversations,
        addMessageToConversation,
        prependMessagesToConversation,
        removeMessageFromConversation,
        updateMessageInConversation,
        updateConversation,
        markConversationMessagesAsRead,
        getConversation,
        onlineMembers,
        setOnlineMembers,
        typingUsers,
        setTypingUsers,
        addTypingUser,
        removeTypingUser,
      }}
    >
      {children}
    </ConversationContext.Provider>
  );
};
