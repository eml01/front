import { Button, Space } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import AiPromptDrawer from './components/AiPromptDrawer';
import BreakDeductionSection from './components/BreakDeductionSection';
import HrRulesV2Table from './components/HrRulesV2Table';
import RuleBuilderDrawer from './components/RuleBuilderDrawer';
import { useHrRulesV2 } from './hooks/useHrRulesV2';
import { IHrRuleV2, IHrRuleV2Payload } from './types';
import { IDepartmentSettings } from '@/types/department-settings.model';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings?: (settings: IDepartmentSettings) => Promise<boolean>;
}

const HrRulesV2: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const { rules, loading, createRule, updateRule, deleteRule, reorderRule } = useHrRulesV2();
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<IHrRuleV2 | null>(null);
  const [aiDraft, setAiDraft] = useState<IHrRuleV2Payload | null>(null);

  const openCreate = () => {
    setEditing(null);
    setAiDraft(null);
    setDrawerOpen(true);
  };

  const openEdit = (rule: IHrRuleV2) => {
    setEditing(rule);
    setAiDraft(null);
    setDrawerOpen(true);
  };

  const handleAiResult = (draft: IHrRuleV2Payload) => {
    setEditing(null);
    setAiDraft(draft);
    setDrawerOpen(true);
  };

  return (
    <div className={className}>
      <header className="page-header">
        <div>
          <h2>{t('SETTINGS.HR.HR_RULES_V2.TITLE', 'Custom HR rules')}</h2>
          <p className="subtitle">
            {t(
              'HR.RULES_V2.PAGE_DESCRIPTION',
              'Define HR rules with conditions (AND) and actions. Rules are evaluated top-to-bottom.',
            )}
          </p>
        </div>
        <Space>
          <Button onClick={() => setAiOpen(true)} icon={<i className="icon-magic" style={{ marginRight: 6 }} />}>
            {t('HR.RULES_V2.AI.OPEN', 'Generate with AI')}
          </Button>
          <Button type="primary" onClick={openCreate}>
            + {t('HR.RULES_V2.ADD_RULE', 'Add rule')}
          </Button>
        </Space>
      </header>

      <BreakDeductionSection currentSettings={currentSettings} updateCurrentSettings={updateCurrentSettings} />

      <HrRulesV2Table
        rules={rules}
        loading={loading}
        onEdit={openEdit}
        onDelete={(id) => deleteRule(id)}
        onMove={(id, newIndex) => reorderRule(id, newIndex)}
      />

      <RuleBuilderDrawer
        visible={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setAiDraft(null);
        }}
        initial={editing ?? aiDraft}
        onSubmit={(payload) => (editing ? updateRule(editing.id, payload) : createRule(payload))}
      />

      <AiPromptDrawer visible={aiOpen} onClose={() => setAiOpen(false)} onUseRule={handleAiResult} />
    </div>
  );
};

export default styled(HrRulesV2)`
  display: flex;
  flex-direction: column;
  gap: 20px;

  .page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .page-header h2 {
    margin: 0;
    font-weight: 600;
  }

  .page-header .subtitle {
    color: #888;
    margin: 4px 0 0 0;
    max-width: 720px;
  }
`;
