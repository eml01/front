import api from '@/api';
import {
  CreateCustomRulePayload,
  CustomRule,
  CustomRuleVocabulary,
  UpdateCustomRulePayload,
} from '../types';

const BASE = 'shifts/custom-rules';

export const getCustomRulesVocabulary = async () => {
  const { response } = await api<CustomRuleVocabulary>(`${BASE}/vocabulary`);
  return response;
};

export const getCustomRules = async () => {
  const { response } = await api<{ data: CustomRule[] }>(BASE);
  return response.data;
};

export const createCustomRule = async (payload: CreateCustomRulePayload) => {
  const { response } = await api<{ data: CustomRule }>(BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const updateCustomRule = async (ruleId: string, payload: UpdateCustomRulePayload) => {
  const { response } = await api<{ data: CustomRule }>(`${BASE}/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const deleteCustomRule = async (ruleId: string) => {
  const { response } = await api<null>(`${BASE}/${ruleId}`, {
    method: 'DELETE',
  });
  return response;
};
