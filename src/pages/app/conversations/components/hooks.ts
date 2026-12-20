import { ConversationMember, ConversationMessage } from '@/types/conversations';
import { FileItem } from './types';

export const useFileExtraction = () => {
  const extractFilesFromMessages = (messages: ConversationMessage[], members?: ConversationMember[]): FileItem[] => {
    const allFiles: FileItem[] = [];

    messages?.forEach((message) => {
      if (message.attachments && message.attachments.length > 0) {
        message.attachments.forEach((attachment) => {
          const isImage = attachment.mime_type?.startsWith('image/') || false;
          const isAudio = attachment.mime_type?.startsWith('video/') || false;

          // Find the sender
          const sender = members?.find((m) => m.id === message.conversation_member_id);
          const senderName = sender?.first_name || 'Unknown';

          allFiles.push({
            name: attachment.original_name,
            url: attachment.path,
            type: attachment.mime_type,
            isImage,
            isAudio,
            size: attachment.size,
            senderName,
            createdAt: message.created_at,
          });
        });
      }
    });

    // Sort by most recent first
    return allFiles.reverse();
  };

  return { extractFilesFromMessages };
};
