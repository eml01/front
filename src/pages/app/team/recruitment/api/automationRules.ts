import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import { listEmailTemplates } from './emailTemplates';
import { listInterviewers } from './interviews';
import { listJobs } from './jobs';
import { getPipeline, listPipelines } from './pipelines';
import {
  AutomationAction,
  AutomationActionType,
  AutomationExecution,
  AutomationRule,
  Paginated,
  Wrapped,
} from '@/pages/app/team/recruitment/types';
import {
  ActionResource,
  AutomationFormOptions,
  AutomationListParams,
  AutomationListResult,
  ExecutionResource,
  RuleResource,
  RuleWritePayload,
} from '../types/automationRules';

const mapAction = (a: ActionResource): AutomationAction => ({
  id: a.id,
  type: a.actionType,
  order: a.executionOrder,
  config: a.actionConfig ?? {},
});

const mapRule = (r: RuleResource): AutomationRule => ({
  id: r.id,
  name: r.name,
  trigger: r.triggerType,
  triggerConditions: r.triggerConditions ?? null,
  isActive: r.isActive,
  runsCount: r.runsCount ?? 0,
  createdAt: r.createdAt,
  actions: (r.actions ?? []).map(mapAction).sort((a, b) => a.order - b.order),
});

export const listAutomationRules = async (
  departmentId: string,
  params: AutomationListParams = {},
): Promise<AutomationListResult> => {
  const { response } = await recruitmentApi<Paginated<RuleResource>>(
    `${departmentId}/automation-rules${toQuery(params)}`,
  );
  return { rules: response.data.map(mapRule), meta: response.meta };
};

export const getAutomationRule = async (departmentId: string, id: string): Promise<AutomationRule> => {
  const { response } = await recruitmentApi<Wrapped<RuleResource>>(`${departmentId}/automation-rules/${id}`);
  return mapRule(response.data);
};

export const createRule = async (departmentId: string, payload: RuleWritePayload): Promise<AutomationRule> => {
  const { response } = await recruitmentApi<Wrapped<RuleResource>>(`${departmentId}/automation-rules`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapRule(response.data);
};

export const updateRule = async (
  departmentId: string,
  id: string,
  payload: Partial<RuleWritePayload>,
): Promise<AutomationRule> => {
  const { response } = await recruitmentApi<Wrapped<RuleResource>>(`${departmentId}/automation-rules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapRule(response.data);
};

export const deleteRule = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/automation-rules/${id}`, { method: 'DELETE' });
};

export const createAction = async (
  departmentId: string,
  ruleId: string,
  actionType: AutomationActionType,
  config: Record<string, unknown>,
  executionOrder: number,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/automation-rules/${ruleId}/actions`, {
    method: 'POST',
    body: JSON.stringify({ actionType, actionConfig: config, executionOrder }),
  });
};

export const updateAction = async (
  departmentId: string,
  ruleId: string,
  actionId: string,
  actionType: AutomationActionType,
  config: Record<string, unknown>,
  executionOrder: number,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/automation-rules/${ruleId}/actions/${actionId}`, {
    method: 'PUT',
    body: JSON.stringify({ actionType, actionConfig: config, executionOrder }),
  });
};

export const deleteAction = async (departmentId: string, ruleId: string, actionId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/automation-rules/${ruleId}/actions/${actionId}`, { method: 'DELETE' });
};

// TODO(recruitment-form-options): the dedicated `automation-rules/form-options` route is not live yet
// (404); compose the option lists from existing resource endpoints and swap back to a single call once
// the backend ships it. A failure of any source rejects the whole query so the editor surfaces an error
// (see RuleEditorModal optionsError) rather than showing a partially-populated form.
export const getAutomationFormOptions = async (departmentId: string): Promise<AutomationFormOptions> => {
  const [pipelineList, jobs, templates, users] = await Promise.all([
    listPipelines(departmentId),
    listJobs(departmentId, { perPage: 100 }),
    listEmailTemplates(departmentId, { perPage: 100 }),
    listInterviewers(departmentId),
  ]);
  const pipelines = await Promise.all(pipelineList.map((p) => getPipeline(departmentId, p.id)));
  return {
    stages: pipelines.flatMap((p) => p.stages).map((s) => ({ value: s.id, label: s.name })),
    jobs: jobs.jobs.map((j) => ({ value: j.id, label: j.title })),
    // Built-in default templates have no DB id until the department customizes
    // them; they are referenced by "type:<slug>", which the backend send-email
    // action resolves at execution time.
    emailTemplates: templates.templates.map((e) => ({ value: e.id ?? `type:${e.type}`, label: e.name })),
    users: users.map((u) => ({ value: u.id, label: u.name })),
  };
};

const mapExecution = (e: ExecutionResource): AutomationExecution => ({
  id: e.id,
  ruleId: e.automationRuleId,
  status: e.status,
  message: e.errorMessage ?? null,
  executedAt: e.createdAt,
});

export const listAutomationExecutions = async (
  departmentId: string,
  ruleId: string,
  page = 1,
): Promise<{ executions: AutomationExecution[]; meta: Paginated<ExecutionResource>['meta'] }> => {
  const { response } = await recruitmentApi<Paginated<ExecutionResource>>(
    `${departmentId}/automation-rules/${ruleId}/executions${toQuery({ page })}`,
  );
  return { executions: response.data.map(mapExecution), meta: response.meta };
};
