import { IUser } from '@/types/user.model';
export interface IDocument {
  id: string;
  creator: IUser;
  user: IUser;
  itemDate: number;
  itemType: string;
  name: string;
  type: string;
  uri: string;
  signature?: boolean;
  signDate?: number;
  sendDate?: number;
  expirationDate?: number;
  sent?: boolean;
  recipientType?: RecipientType;
  users?: string[];
  skills?: string[];
  statuses?: string[];
  templateName?: string | null;
  userList: {
    recordId: string;
    displayName: string;
    pdf_file: string;
    sign: boolean;
    signDate: number;
  }[];
}

type RecipientType = 'ALL' | 'USERS' | 'STATUSES' | 'SKILLS';
export interface IDocumentTemplate extends IDocument {
  createdDate: number;
  locked: boolean;
}

export interface IDocumentPlaceholder {
  id: string;
  label: string;
  type: string;
}
