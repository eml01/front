import { ACTION_SCOPES, ACTION_TYPES, CONDITION_TYPES, OPERATORS, RULE_TYPES } from './constants';

export type ConditionType = (typeof CONDITION_TYPES)[number];
export type Operator = (typeof OPERATORS)[number];
export type ActionType = (typeof ACTION_TYPES)[number];
export type ActionScope = (typeof ACTION_SCOPES)[number];
export type RuleType = (typeof RULE_TYPES)[number];

export interface IHrRuleV2Condition {
  id?: number;
  group_id: number;
  position: number;
  condition_type: ConditionType;
  operator: Operator;
  value_json: Record<string, unknown>;
}

export interface IResolvedHrCode {
  id: number;
  code: string;
  name: string;
}

export interface IHrRuleV2Action {
  id?: number;
  position: number;
  action_type: ActionType;
  hr_timesheet_code_id?: number | null;
  hr_timesheet_code?: IResolvedHrCode | null;
  scope?: ActionScope | null;
  params_json?: Record<string, unknown> | null;
}

export interface IHrRuleV2 {
  id: number;
  department_id: number;
  scope_user_id?: number | null;
  name?: string | null;
  description?: string | null;
  type: RuleType;
  active: boolean;
  stop_on_match: boolean;
  position: number;
  ai_generated: boolean;
  ai_prompt?: string | null;
  conditions: IHrRuleV2Condition[];
  actions: IHrRuleV2Action[];
}

export interface IHrRuleV2Payload {
  scope_user_id?: number | null;
  name?: string | null;
  description?: string | null;
  type: RuleType;
  active?: boolean;
  stop_on_match?: boolean;
  position?: number;
  ai_generated?: boolean;
  ai_prompt?: string | null;
  conditions: IHrRuleV2Condition[];
  actions: IHrRuleV2Action[];
}
