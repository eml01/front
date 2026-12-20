import { IUserStatus } from '@/types/user-status.model';
import { IUser } from '@/types/user.model';

type MessageType = 'FREE_SHIFT_ALERT' | 'CUSTOM';
type MessageStatus = 'SENT' | 'SCHEDULED';

export interface IMessage {
  id?: string;
  type?: MessageType;
  sendingDate?: number;
  subject?: string;
  message?: string;
  recipients?: {
    userCategories: IUserStatus[];
  };
  status?: MessageStatus;
  createdBy?: IUser;
  createdAt?: number;
  email?: boolean;
  app?: boolean;
  sms?: boolean;
}
