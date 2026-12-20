export type v4PrintSchedulePayload = {
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
  viewType: 'day' | 'week' | 'month';
  fileType: 'styleSheet' | 'pdf';
  shiftTypes?: '1' | '2' | '3';
  sections?: string[];
  userCategories?: string[];
  skills?: string[];
  showCosts?: boolean;
  showTasks?: boolean;
  showSections?: boolean;
  showAttributes?: boolean;
  showSkills?: boolean;
  showUserCategories?: boolean;
  mergeSections?: boolean;
  includeUnpublished?: boolean;
  showComments?: boolean;
  showHours?: boolean;
  showTags?: boolean;
  orderBy?: 'skills' | 'sections' | 'user_status' | 'startdate';
  orderDirection?: 'asc' | 'desc';
  compactView?: boolean;
  directDownload?: boolean;
};

export type V4ShiftExtraInfo = {
  updatedAt: string | null;
  createdAt: string | null;
  createdBy: string;
  dimonaIds: string[];
  contracts: { id: string; sent: boolean; signed: boolean }[];
};

export type V4Notification = {
  id: string;
  type: string;
  data: {
    message: string;
    description: string;
    link: string;
    action: string;
  };
  readAt?: string;
  createdAt?: string;
};

export type V4TagsResponse = {
  id: string;
  department_id: string;
  label: string;
  slug: string;
  slugSet: boolean;
  color: string;
};

export type RandstadPosition = {
  id: string;
  label: string;
  slug: string;
};

export type RandstadTalent = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  ssin: string | null;
  locationIds: string[];
};
