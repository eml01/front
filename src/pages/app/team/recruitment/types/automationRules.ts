import { AutomationActionType, AutomationRule, AutomationTrigger, Paginated } from '@/pages/app/team/recruitment/types';

export type ActionResource = {
  id: string;
  actionType: AutomationActionType;
  actionConfig: Record<string, unknown> | null;
  executionOrder: number;
};

export type RuleResource = {
  id: string;
  name: string;
  triggerType: AutomationTrigger;
  triggerConditions?: Record<string, unknown> | null;
  isActive: boolean;
  executionOrder: number;
  runsCount?: number;
  createdAt: string;
  actions?: ActionResource[];
};

export type AutomationListParams = {
  search?: string;
  triggerType?: AutomationTrigger;
  isActive?: boolean;
  perPage?: number;
  page?: number;
};

export type AutomationListResult = {
  rules: AutomationRule[];
  meta: Paginated<RuleResource>['meta'];
};

export type RuleWritePayload = {
  name: string;
  triggerType: AutomationTrigger;
  triggerConditions?: Record<string, unknown> | null;
  description?: string | null;
  isActive?: boolean;
  executionOrder?: number;
};

export type AutomationOption = {
  value: string;
  label: string;
};

export type AutomationFormOptions = {
  stages: AutomationOption[];
  jobs: AutomationOption[];
  emailTemplates: AutomationOption[];
  users: AutomationOption[];
};

export type ExecutionResource = {
  id: string;
  automationRuleId: string;
  status: 'success' | 'failed';
  errorMessage: string | null;
  createdAt: string;
};

export type ControlKind = 'template' | 'user' | 'stage' | 'job' | 'source' | 'text' | 'number';

export type ConfigField = {
  key: string;
  control: ControlKind;
  required: boolean;
  labelKey: string;
};
