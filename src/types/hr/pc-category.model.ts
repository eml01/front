export interface IPcCategory {
  id: string;
  name_en: string;
  name_fr: string;
  name_nl: string;
  salary: number;
  functions: IPcCategory[];
}
