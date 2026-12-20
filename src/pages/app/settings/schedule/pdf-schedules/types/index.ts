export type WeeklySchedulesResponse = {
  id: string;
  accountId: string | null;
  departmentId: string | null;
  name: string;
  recipients: string[];
  freeshifts: boolean;
  tasks: boolean;
  section: boolean;
  skills: boolean;
  comment: boolean;
  breaks: boolean;
  totalHours: boolean;
  attributes: boolean;
  niss: boolean;
  cost: boolean;
  generation: boolean;
  accessibility: boolean;
  shiftsColors: boolean;
  dateCreated: string;
  dateModified: string | null;
  userCategories: string[];
};

export type WeeklySchedulesPaginatedResponse = {
  data: WeeklySchedulesResponse[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
};

export type WeeklySchedulePayload = {
  accessibility: boolean;
  attributes: boolean;
  autosend: boolean;
  breaks: boolean;
  comment: boolean;
  cost: boolean;
  freeshifts: boolean;
  generation: boolean;
  name: string;
  niss: boolean;
  recipients: string;
  section: boolean;
  shiftsColors: boolean;
  skills: boolean;
  tasks: boolean;
  totalHours: boolean;
  userCategories: string[];
};
