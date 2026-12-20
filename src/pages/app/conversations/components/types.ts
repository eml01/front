import { Conversation, ConversationMember } from '@/types/conversations';

export interface FileItem {
  name: string;
  url: string;
  type: string;
  isImage: boolean;
  isAudio: boolean;
  size: number;
  senderName: string;
  createdAt: string;
}

export interface ConversationDetailsProps {
  className?: string;
  conversation: Conversation;
  onConversationUpdate: () => void;
}

export interface MemberItemProps {
  member: ConversationMember;
  currentUserId?: string;
  onViewProfile: (member: ConversationMember) => void;
  onStartPrivateConversation: (member: ConversationMember) => void;
  onRemoveMember: (member: ConversationMember) => void;
  isOnline: boolean;
}

export interface AddMemberModalProps {
  visible: boolean;
  loading: boolean;
  selectedUserRecordIds: string[];
  members: ConversationMember[];
  onCancel: () => void;
  onConfirm: () => void;
  onSelectionChange: (ids: string[]) => void;
}
