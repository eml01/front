import { RcFile } from 'antd/es/upload/interface';

export type ComponentCreateTemplate = {
  name: string;
  section_id: string;
  is_default: boolean;
  details: {
    id: string;
    hour: string;
    day_in_week: string;
    value: number;
  }[];
} | null;

export type V4TurnoverTemplateResponse = {
  id: string;
  name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  start_date: string | null;
  end_date: string | null;
  department_id: string;
  section_id: string;
  details?: {
    id: string;
    day_in_week: string;
    hour: string;
    value: number;
  }[];
};

export type CreateTemplatePayload = {
  name: string;
  isDefault: boolean;
  sectionId: string | null;
  details: {
    monday: { [$key: string]: number };
    tuesday: { [$key: string]: number };
    wednesday: { [$key: string]: number };
    thursday: { [$key: string]: number };
    friday: { [$key: string]: number };
    saturday: { [$key: string]: number };
    sunday: { [$key: string]: number };
  };
};

export type UpdateTemplatePayload = {
  name: string;
  isDefault: boolean;
  sectionId: string | null;
  details: {
    monday: { [$key: string]: number };
    tuesday: { [$key: string]: number };
    wednesday: { [$key: string]: number };
    thursday: { [$key: string]: number };
    friday: { [$key: string]: number };
    saturday: { [$key: string]: number };
    sunday: { [$key: string]: number };
  };
};

export type UploadTemplatePayload = {
  name: string;
  sectionId: string;
  file: RcFile;
};

export type TemplateData = {
  id: string;
  day: string;
  sum: number;
};
