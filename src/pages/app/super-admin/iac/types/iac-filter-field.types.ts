export interface IIacFilterField {
  [key: string]: IIacFilterFieldType;
}

export type IIacFilterFieldType = 'int' | 'string' | 'boolean' | 'date';
