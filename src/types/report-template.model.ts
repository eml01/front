export interface IReportTemplate {
  id: string;
  name: string;
  active: boolean;
  includeLeaves: boolean;
  includeCosts: boolean;
  includeTasks: boolean;
  columns: IReportTemplateColumn[];
  calculationMethod: null | 'shift' | 'clocking';
}

export interface IReportTemplateField {
  type: string;
  fields: {
    id: string;
    label?: string;
    type: string;
    fields?: {
      id: string;
      label: string;
      mandatory: boolean | null;
    }[];
  }[];
}

export interface IReportTemplateColumn {
  id: string;
  title: string;
  position: number;
  fields?: IReportTemplateColumnField[];
  concat_character: string;
}

export interface IReportTemplateColumnField {
  id: string;
  label?: string;
  format?: string | null;
  text_transform?: 'uppercase' | 'lowercase' | 'sentencecase' | null;
  attributeFieldId?: string | null;
}
