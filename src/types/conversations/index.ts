export type ConversationMessageType = 'text' | 'image' | 'file' | 'audio' | 'system';

export type ConversationSystemMessageMetadata = {
  event_type: 'conversation_renamed' | 'member_added' | 'member_removed' | 'member_left';
  actor_name?: string;
  member_name?: string;
  member_names?: string[];
  old_name?: string;
  new_name?: string;
};

export type ConversationMessagesPagination = {
  has_more: boolean;
  next_cursor: string | null;
};

export type Conversation = {
  created_at: string;
  creator_record_id: string;
  creator_main_id: string;
  deleted_at: string | null;
  department_id: string;
  id: string;
  members: ConversationMember[];
  messages: ConversationMessage[];
  messages_pagination?: ConversationMessagesPagination;
  name: string | null;
  picture: string | null;
  unread_count: number;
};

export type ConversationMember = {
  avatar: string | null;
  conversation_id: string;
  created_at: string;
  deleted_at: string | null;
  first_name: string;
  full_name: string;
  email: string;
  id: string;
  initials: string;
  last_name: string;
  main_id: string;
  ressource_record_id: string;
  updated_at: string;
};

export type ConversationMessage = {
  attachments: ConversationMessageAttachment[] | null;
  deleted: boolean;
  id: string;
  conversation_id: string;
  conversation_member_id: string;
  type: ConversationMessageType;
  content: string | null;
  metadata: ConversationSystemMessageMetadata | null;
  created_at: string;
  updated_at: string;
  is_read: boolean;
};

export type ConversationMessagesPage = {
  messages: ConversationMessage[];
  has_more: boolean;
  next_cursor: string | null;
};

export type ConversationMessageAttachment = {
  path: string;
  original_name: string;
  size: number;
  mime_type: string;
};
