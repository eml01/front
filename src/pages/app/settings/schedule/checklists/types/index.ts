export type V4Checklist = {
  id: string;
  name: string;
  description?: string;
  items: {
    id: string;
    label: string;
    position: number;
    type: 'BOOLEAN' | 'YES_NO' | 'NUMERIC' | 'PHOTO' | 'TEXT';
    isRequired?: boolean;
    meta?: {
      min?: number;
      max?: number;
      maxLength?: number;
    } | null;
  }[];
};

export type CreateChecklistPayload = Omit<V4Checklist, 'id'>;

export type UpdateChecklistPayload = Omit<V4Checklist, 'id'>;

export type V4ChecklistResponse = {
  data: V4Checklist[];
  meta: {
    from: number;
    to: number;
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type GetCheckListsParams = {
  page?: number;
  perPage?: number;
  q?: string;
};

export type V4ChecklistInstance = {
  id: string;
  checklistTemplateId: string;
  shiftId: string;
  clockingId: string | null;
  departmentId: string;
  recordId: string;
  status: 'pending' | 'in_progress' | 'completed';
  templateSnapshot: V4Checklist['items'];
  startedAt: string | null;
  completedAt: string | null;
  responses: any[];
};
