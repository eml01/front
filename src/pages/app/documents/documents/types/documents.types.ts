import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';

export type V4Document = {
  id: string;
  title: string;
  type: V4DocumentContentType;
  adminSignatureId: string;
  documentFileId?: string;
  templateId?: string | null;
  // template-based zoned document whose zones can still be re-pulled from the
  // template (no recipient has signed yet) - BUG-4704
  canResyncZones?: boolean;
  html: string;
  file: string;
  directory: string;
  fileName: string;
  signatureRequired: boolean;
  expiryDate?: string;
  recipients: V4DocumentRecipient[];
  variables: V4DocumentVariable[];
  zones?: V4DocumentZone[];
  userDocuments: V4DocumentUserDocument[];
  creator: {
    id: string;
    fullName: string;
  };
  sentAt: string | null;
  images: string[];
  createdAt: string;
};

export type V4DocumentRecipient = {
  type: 'users' | 'status' | 'skills' | 'sections';
  ids: string[];
};

export type V4DocumentVariable = {
  top: number;
  right: number;
  width: number;
  height: number;
  type: string;
  align: 'left' | 'center' | 'right';
};

export type V4DocumentContentType = 'upload' | 'html' | 'zoned';

export type V4DocumentUserDocument = {
  employee: {
    recordId: string;
    fullName: string;
  };
  file: string;
  pdfAvailable?: boolean;
  id: string;
  sentAt: string | null;
  signedAt: string | null;
};

type V4ManageDocumentBasePayload = {
  type: V4DocumentContentType;
  title: string;
  recipients: V4DocumentRecipient[];
  signatureRequired: boolean;
  adminSignatureId?: string;
  templateId?: string;
  expiryDate?: string;
  fileName: string;
  message?: string;
};

export type V4ManageDocumentPayload =
  | (V4ManageDocumentBasePayload & {
      type: 'html';
      html: string;
    })
  | (V4ManageDocumentBasePayload & {
      type: 'upload';
      file: string;
    })
  | (V4ManageDocumentBasePayload & {
      type: 'zoned';
      file: string;
      zones: V4DocumentZone[];
    });
