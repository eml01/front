export type V4SignedStorageUrlPayload = {
  urls: V4SignedStorageFile[];
  files: File[];
};

export type V4SignedStorageFile = {
  filename: string;
  filetype: string;
};

export type V4SignedUrl = {
  filename: string;
  filetype: string;
  url: string;
  headers: {
    [key: string]: string[];
  };
};

export type V4DocumentVariables = {
  account: {
    [key: string]: string;
  };
  department: {
    [key: string]: string;
  };
  document: {
    [key: string]: string;
  };
  user_custom: {
    [key: string]: string;
  };
  user_general: {
    [key: string]: string;
  };
};
