export type ChecklistTemplateItem = {
  id: string;
  label: string;
  type: string;
  position: number;
  meta: Record<string, any> | null;
  isRequired: boolean;
};

export type ChecklistResponse = {
  id: string;
  templateItemId: string;
  label: string;
  type: string;
  answer: any;
  recordedBy: string;
  recordedAt: string;
};

export type ChecklistAudit = {
  instance: {
    id: string;
    checklistTemplateId: string;
    shiftId: string;
    shiftStartAt: string | null;
    shiftEndAt: string | null;
    clockingId: string | null;
    departmentId: string;
    // null for a checklist set on a shift nobody is assigned to
    recordId: string | null;
    status: 'completed' | 'in_progress' | 'pending';
    templateSnapshot: ChecklistTemplateItem[];
    startedAt: string;
    completedAt: string | null;
    responses: ChecklistResponse[];
  };
  // null once the template has been deleted: the instance keeps its own templateSnapshot
  template: {
    id: string;
    departmentId: string;
    name: string;
    description: string | null;
    items: ChecklistTemplateItem[];
  } | null;
  responses: ChecklistResponse[];
  startAt: string | null;
  endAt: string | null;
  context: {
    section: { id: number; name: string } | null;
  } | null;
  summary: {
    totalItems: number;
    completedItems: number;
  };
};

export type ChecklistAuditsResponse = {
  data: ChecklistAudit[];
  links: { first: string | null; last: string | null; prev: string | null; next: string | null };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    per_page: number;
    to: number;
    total: number;
  };
};

export type GetChecklistAuditsParams = {
  page?: number;
  perPage?: number;
  status?: string;
  shiftId?: string;
  from?: string;
  to?: string;
  recordId?: string;
};
