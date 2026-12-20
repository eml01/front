export type V4Signature = {
  id: string;
  name: string;
  title: string;
  default: boolean;
  url: string;
  usedInTemplates: { id: string; name: string }[];
};

export type CreateSignaturePayload = {
  name: string;
  signaturePath: string;
  title: string;
  default: boolean;
};

export type UpdateSignaturePayload = {
  id: string;
  name: string;
  signaturePath?: string;
  title: string;
  default: boolean;
};

export type RequestSignedUrlPayload = {
  urls: {
    filename: string;
    filetype: string;
  }[];
};

export type RequestSignedUrlResponse = {
  filename: string;
  filetype: string;
  headers: {
    [key: string]: string[];
  };
  url: string;
};

export type CreateDocumentFilePayload = {
  file: string;
};
