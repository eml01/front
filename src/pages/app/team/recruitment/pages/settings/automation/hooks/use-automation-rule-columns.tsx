import Icon from '@/components/icon/Icon';
import React, { useMemo } from 'react';
import { Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ConfirmDelete, IconAction } from '@/pages/app/team/recruitment/components';
import type { ColumnsType } from 'antd/es/table';
import type { AutomationRule } from '@/pages/app/team/recruitment/types';

const RowActions = styled.span`
  display: flex;
  gap: 4px;
`;

type Params = {
  onToggleActive: (rule: AutomationRule, isActive: boolean) => void;
  onHistory: (rule: AutomationRule) => void;
  onEdit: (rule: AutomationRule) => void;
  onRemove: (rule: AutomationRule) => void;
};

export const useAutomationRuleColumns = ({
  onToggleActive,
  onHistory,
  onEdit,
  onRemove,
}: Params): ColumnsType<AutomationRule> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<AutomationRule>>(
    () => [
      { title: t('SETTINGS.AUTOMATION.COL_RULE'), key: 'rule', render: (_: unknown, r: AutomationRule) => r.name },
      {
        title: t('SETTINGS.AUTOMATION.COL_TRIGGER'),
        key: 'trigger',
        render: (_: unknown, r: AutomationRule) => t(`AUTOMATION_TRIGGER.${r.trigger.toUpperCase()}`, r.trigger),
      },
      {
        title: t('SETTINGS.AUTOMATION.COL_ACTIONS'),
        key: 'actions',
        render: (_: unknown, r: AutomationRule) => r.actions.length,
      },
      {
        title: t('SETTINGS.AUTOMATION.COL_RUNS'),
        key: 'runs',
        render: (_: unknown, r: AutomationRule) => r.runsCount,
      },
      {
        title: t('SETTINGS.AUTOMATION.COL_ACTIVE'),
        key: 'active',
        render: (_: unknown, r: AutomationRule) => (
          <Switch checked={r.isActive} onChange={(v) => onToggleActive(r, v)} />
        ),
      },
      {
        title: t('COMMON.ACTIONS'),
        key: 'row-actions',
        width: 130,
        render: (_: unknown, r: AutomationRule) => (
          <RowActions>
            <IconAction title={t('SETTINGS.AUTOMATION.HISTORY')} icon={<Icon icon={['fas', 'clock-rotate-left']} />} onClick={() => onHistory(r)} />
            <IconAction title={t('COMMON.EDIT')} icon={<Icon icon={['far', 'pen-to-square']} />} onClick={() => onEdit(r)} />
            <ConfirmDelete onConfirm={() => onRemove(r)}>
              <IconAction title={t('COMMON.DELETE')} icon={<Icon icon={['fas', 'trash-can']} />} danger />
            </ConfirmDelete>
          </RowActions>
        ),
      },
    ],
    [t, onToggleActive, onHistory, onEdit, onRemove],
  );
};
