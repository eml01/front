export interface POSColorType {
  title: string;
  key: POSColorKey;
  colors: string[];
  selected: string | null;
  custom: boolean;
}

export type POSColorKey = 'primary' | 'secondary' | 'background' | 'disabled' | 'error';
