import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';

export type V4DocumentTemplate = {
  id: string;
  creator: {
    id: string;
    fullName: string;
  };
  createdAt: string;
  directory: string | null;
  fields: {
    signatureId: string;
    signatureRequired: boolean;
  };
  file: string | null;
  fileName: string | null;
  documentFileId: string | null;
  html: string | null;
  name: string;
  type: 'html' | 'upload' | 'zoned';
  images: string[];
  zones?: V4DocumentZone[];
  variables: V4DocumentTemplateVariable[];
};

export type V4DocumentTemplateVariable = {
  top: number;
  right: number;
  width: number;
  height: number;
  type: string;
  align: 'left' | 'center' | 'right';
};

type V4ManageDocumentTemplateBasePayload = {
  name: string;
  fields?: {
    signatureRequired: boolean;
    signatureId: string | null;
  };
};

export type V4ManageDocumentTemplatePayload =
  | (V4ManageDocumentTemplateBasePayload & {
      type: 'html';
      html: string;
    })
  | (V4ManageDocumentTemplateBasePayload & {
      type: 'upload';
      file: string;
    })
  | (V4ManageDocumentTemplateBasePayload & {
      type: 'zoned';
      file: string | null;
      zones: V4DocumentZone[];
    });
