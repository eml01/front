export type V4ShiftTemplateResponse = {
  id: string;
  name: string;
  sectionId: string;
  departmentId: string;
};

export type V4ShiftTemplateDetailResponse = {
  id: string;
  endHour?: number;
  endMinute?: number;
  startHour?: number;
  startMinute?: number;
  shiftType?: number;
  attributes?: string[];
  comment?: string | null;
  count?: number | null;
  dayNumber?: number | null;
  dayoffPaid?: boolean | null;
  dayoffType?: string | null;
  fullDay?: boolean | null;
  hrCode?: string | null;
  packageId?: string | null;
  ressourceRecordId?: number | null;
  skills?: string[];
  tagIds?: string[];
  breaks: {
    duration?: number | null;
    paid?: boolean | null;
  }[];
  tasks: {
    endDate?: string | null;
    startDate?: string | null;
    taskId?: number | null;
  }[];
};

export type V4UpdateShiftTemplatePayload = {
  name: string;
  sectionId: string | null;
};

export type V4UpdateShiftTemplateDetailPayload = {
  dayNumber?: number;
  startHour?: number;
  startMinute?: number;
  endHour?: number;
  endMinute?: number;
  shiftType?: number;
  ressourceRecordId?: string | null;
  attributes?: string[];
  comment?: string | null;
  dayoffPaid?: boolean | null;
  dayoffType?: string | null;
  fullDay?: boolean | null;
  hrCode?: string | null;
  packageId?: string | null;
  skills?: string[];
  tagIds?: string[];
  breaks?: { duration?: number | null; paid?: boolean | null }[];
  tasks?: { taskId?: number | null; startDate?: string | null; endDate?: string | null }[];
};

export type TemplateTaskFormValue = { taskId?: string; startDate?: string; endDate?: string };
