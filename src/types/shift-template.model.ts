export interface IShiftTemplate {
  id?: string;
  template_name?: string;
  section?: string;
  shifts?: IShiftTemplateShift[];
}

export interface IShiftTemplateShift {
  attributes?: string | null;
  comment?: string | null;
  count?: number | null;
  daynumber?: number | null;
  dayoff_paid?: boolean | null;
  dayoff_type?: string | null;
  endhour?: number | null;
  endminute?: number | null;
  fullday?: boolean | null;
  hr_code?: string | null;
  package_id?: string | null;
  pauses: {
    duration?: number | null;
    paid?: boolean | null;
  }[];
  ressource_record_id?: number | null;
  shyft_type?: number | null;
  skills?: string | null;
  starthour?: number | null;
  startminute?: number | null;
  tasks: {
    enddate?: string | null;
    startdate?: string | null;
    task_id?: number | null;
  }[];
  tagIds?: string[];
}
