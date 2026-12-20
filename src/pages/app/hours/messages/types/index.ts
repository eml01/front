import { IMessage } from '@/types/message.model';

export type MessageStatus = 'SCHEDULED' | 'SENT';
export type MessageStatusFilter = MessageStatus | undefined;
export type MessageSortBy = 'created' | 'sent';
export type MessageSortDirection = 'asc' | 'desc';

export type V4Message = Omit<IMessage, 'sendingDate' | 'createdAt'> & {
  sendingDate?: string;
  createdAt?: string;
};

export type GetMessagesParams = {
  page?: number;
  perPage?: number;
  sortBy?: MessageSortBy;
  sortDirection?: MessageSortDirection;
  status?: MessageStatus;
};

export type V4MessagesResponse = {
  data: V4Message[];
  links?: Record<string, string | null>;
  meta: {
    current_page: number;
    per_page: number;
    total: number;
  };
};

export type V4MessageResponse = {
  data: V4Message;
};

export type CreateMessagePayload = {
  type: 'CUSTOM';
  subject: string;
  message: string;
  sendingDate?: string | null;
  recipients: {
    userCategories: string[];
  };
  email: boolean;
  app: boolean;
  sms: boolean;
};
