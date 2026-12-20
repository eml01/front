export interface DriveFolder {
  id: string;
  name: string;
  color: string;
}

export type CreateFolderPayload = {
  name: string;
  color?: string;
};

export type UpdateFolderPayload = {
  name: string;
  color?: string;
};

export type FolderType = 'contracts' | 'documents' | 'secures' | 'autres' | 'payslips' | string | null;
