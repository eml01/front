export interface IIacFilter {
  id: string;
  name: string;
  filters: IIacNewFilterProperty[];
  columns: string[];
  main_id: string;
  created_at: string;
  updated_at: string;
}

export interface IIacNewFilterProperty {
  id: string;
  field: string;
  option: string;
  value: string | number | boolean;
}
