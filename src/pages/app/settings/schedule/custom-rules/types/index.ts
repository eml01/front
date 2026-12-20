export type CustomRuleWidget = 'multiselect' | 'number' | 'toggle' | 'text' | 'timerange';

export type CustomRuleValueTypeMeta = {
  operators: string[];
  widget: CustomRuleWidget;
};

export type CustomRuleOption = {
  value: string;
  label: string;
  unassigned?: boolean;
};

export type CustomRuleConditionSubject = {
  key: string;
  valueType: string;
  requiresUser: boolean;
  options: CustomRuleOption[];
};

export type CustomRuleConstraintMetric = {
  key: string;
  valueType: string;
  unit: string | null;
  scope: string;
  requiresUser: boolean;
  defaultOperator: string;
};

export type CustomRuleVocabulary = {
  valueTypes: Record<string, CustomRuleValueTypeMeta>;
  conditionSubjects: CustomRuleConditionSubject[];
  constraintMetrics: CustomRuleConstraintMetric[];
  maxClauses: number;
};

export type CustomRuleCondition = {
  subject: string;
  operator: string;
  value: string[] | number | number[];
};

export type CustomRuleConstraint = {
  metric: string;
  operator: string;
  value: number | number[] | string[] | null;
};

export type CustomRuleClause = {
  condition: CustomRuleCondition;
  constraint: CustomRuleConstraint;
  hardFail: boolean;
};

export type CustomRule = {
  id: string;
  name: string;
  active: boolean;
  pos: number;
  clauses?: CustomRuleClause[];
  corrupt?: boolean;
};

export type CreateCustomRulePayload = {
  name: string;
  active?: boolean;
  pos?: number;
  clauses: CustomRuleClause[];
};

export type UpdateCustomRulePayload = Partial<CreateCustomRulePayload>;
