import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { AutomationActionType, AutomationRule, AutomationTrigger } from '@/pages/app/team/recruitment/types';
import {
  createAction,
  createRule,
  deleteAction,
  deleteRule,
  getAutomationFormOptions,
  getAutomationRule,
  listAutomationExecutions,
  listAutomationRules,
  updateAction,
  updateRule,
} from '../api/automationRules';
import { AutomationFormOptions, AutomationListParams, RuleWritePayload } from '../types/automationRules';

const KEY = 'recruitment-automation-rules';
const FORM_OPTIONS_KEY = 'recruitment-automation-form-options';

export const useAutomationRules = (params: AutomationListParams = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listAutomationRules(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useAutomationRule = (id?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'detail', id],
    queryFn: () => getAutomationRule(activeDepartmentId as string, id as string),
    enabled: !!activeDepartmentId && !!id,
  });
};

export const useAutomationFormOptions = (enabled = true) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [FORM_OPTIONS_KEY, activeDepartmentId],
    queryFn: () => getAutomationFormOptions(activeDepartmentId as string),
    enabled: !!activeDepartmentId && enabled,
    staleTime: 5 * 60 * 1000,
  });
};

export const useAutomationExecutions = (ruleId?: string, page = 1) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'executions', ruleId, page],
    queryFn: () => listAutomationExecutions(activeDepartmentId as string, ruleId as string, page),
    enabled: !!activeDepartmentId && !!ruleId,
    keepPreviousData: true,
  });
};

export const useCreateAutomationRule = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (p: RuleWritePayload) => createRule(activeDepartmentId as string, p),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateAutomationRule = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<RuleWritePayload> }) =>
      updateRule(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteAutomationRule = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteRule(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateAutomationAction = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({
      ruleId,
      type,
      config,
      order,
    }: {
      ruleId: string;
      type: AutomationActionType;
      config: Record<string, unknown>;
      order: number;
    }) => createAction(activeDepartmentId as string, ruleId, type, config, order),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateAutomationAction = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({
      ruleId,
      actionId,
      type,
      config,
      order,
    }: {
      ruleId: string;
      actionId: string;
      type: AutomationActionType;
      config: Record<string, unknown>;
      order: number;
    }) => updateAction(activeDepartmentId as string, ruleId, actionId, type, config, order),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteAutomationAction = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ ruleId, actionId }: { ruleId: string; actionId: string }) =>
      deleteAction(activeDepartmentId as string, ruleId, actionId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export type AutomationRuleFormValues = {
  name: string;
  trigger: AutomationTrigger;
  isActive: boolean;
};

export type AutomationActionDraft = {
  id?: string;
  type: AutomationActionType;
  config: Record<string, unknown>;
};

export const useSaveAutomationRule = () => {
  const createRuleMut = useCreateAutomationRule();
  const updateRuleMut = useUpdateAutomationRule();
  const createActionMut = useCreateAutomationAction();
  const updateActionMut = useUpdateAutomationAction();
  const deleteActionMut = useDeleteAutomationAction();
  return useMutation({
    mutationFn: async ({
      values,
      rule,
      conditions,
      actions,
    }: {
      values: AutomationRuleFormValues;
      rule: AutomationRule | null;
      conditions: Record<string, unknown>;
      actions: AutomationActionDraft[];
    }) => {
      const payload = {
        name: values.name.trim(),
        triggerType: values.trigger,
        triggerConditions: Object.keys(conditions).length ? conditions : null,
        isActive: values.isActive,
      };
      const saved = rule
        ? await updateRuleMut.mutateAsync({ id: rule.id, payload })
        : await createRuleMut.mutateAsync(payload);
      const ruleId = saved.id;

      const actionErrors: unknown[] = [];
      const guard = (p: Promise<unknown>) => p.catch((err) => actionErrors.push(err));

      const existing = rule?.actions ?? [];
      const keptIds = actions.filter((r) => r.id).map((r) => r.id);
      await Promise.all(
        existing
          .filter((a) => !keptIds.includes(a.id))
          .map((a) => guard(deleteActionMut.mutateAsync({ ruleId, actionId: a.id }))),
      );
      await Promise.all(
        actions.map((r, i) =>
          guard(
            r.id
              ? updateActionMut.mutateAsync({ ruleId, actionId: r.id, type: r.type, config: r.config, order: i })
              : createActionMut.mutateAsync({ ruleId, type: r.type, config: r.config, order: i }),
          ),
        ),
      );
      return actionErrors;
    },
  });
};
