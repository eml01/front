import { useAppState } from '@/hooks/use-app-state';
import axios from 'axios';
import { message } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IHrRuleV2, IHrRuleV2Payload } from '../types';

const baseUrl = `${process.env.REACT_APP_API_URL}/v3/hr/rules-v2`;

const byOrder = (a: IHrRuleV2, b: IHrRuleV2) => Number(b.active) - Number(a.active) || a.position - b.position;

export const useHrRulesV2 = () => {
  const { activeDepartment } = useAppState();
  const { t } = useTranslation();
  const [rules, setRules] = useState<IHrRuleV2[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const params = { departmentId: activeDepartment?.id };

  const fetchRules = useCallback(() => {
    if (!activeDepartment?.id) return Promise.resolve([]);
    setLoading(true);
    return axios
      .get<IHrRuleV2[]>(baseUrl, { params })
      .then(({ data }) => {
        setRules(data);
        return data;
      })
      .catch((err) => {
        message.error(err?.response?.data?.message || t('HR.RULES_V2.LIST_ERROR', 'Could not load rules'));
        return [];
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDepartment?.id]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const createRule = (payload: IHrRuleV2Payload) =>
    axios.post<IHrRuleV2>(baseUrl, { ...payload, departmentId: activeDepartment?.id }).then(({ data }) => {
      setRules((prev) => [...prev, data].sort(byOrder));
      return data;
    });

  const updateRule = (id: number, payload: IHrRuleV2Payload) =>
    axios
      .patch<IHrRuleV2>(`${baseUrl}/${id}`, { ...payload, departmentId: activeDepartment?.id })
      .then(({ data }) => {
        setRules((prev) => prev.map((r) => (r.id === id ? data : r)).sort(byOrder));
        fetchRules();
        return data;
      });

  const deleteRule = (id: number) =>
    axios.delete(`${baseUrl}/${id}`, { params }).then(() => {
      setRules((prev) => prev.filter((r) => r.id !== id));
      fetchRules();
    });

  const reorderRule = (id: number, newIndex: number) =>
    axios.patch(`${baseUrl}/${id}/order`, { new_index: newIndex }, { params }).then(() => fetchRules());

  return { rules, loading, fetchRules, createRule, updateRule, deleteRule, reorderRule };
};
