import { IUser } from './user.model';

export interface IHrSheetData {
  exports: IHrSheetExport[];
  down: boolean;
}

export interface IHrSheetExport {
  id: string;
  createdAt: number;
  sendingDate: number;
  createdBy: IUser;
  start: number;
  end: number;
  period: string;
  export: {
    partner: string;
    exported: boolean;
    url: string;
  } | null;
  files?: {
    url: string;
    name: string;
  }[];
}
