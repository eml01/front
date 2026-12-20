import Icon from '@/components/icon/Icon';
import { AutomationRule } from '@/pages/app/team/recruitment/types';
import {
  useAutomationRules,
  useDeleteAutomationRule,
  useUpdateAutomationRule,
} from '@/pages/app/team/recruitment/hooks/useAutomationRules';
import { EmptyState, HelpExample, HelpQuestion, HelpText, Panel } from '@/pages/app/team/recruitment/components';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { Alert, Button, Popover, Spin, Table, message } from 'antd';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';
import AutomationExecutionsDrawer from './AutomationExecutionsDrawer';
import RuleEditorModal from './RuleEditorModal';
import { useAutomationRuleColumns } from './hooks/use-automation-rule-columns';
import { recruitmentTable } from '@/pages/app/team/recruitment/styles/table';

const AutomationPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const { data, isLoading, isError } = useAutomationRules({ perPage: 100 });
  const rules = data?.rules ?? [];
  const updateRuleMut = useUpdateAutomationRule();
  const deleteRuleMut = useDeleteAutomationRule();

  const [editor, setEditor] = useState<{ open: boolean; rule: AutomationRule | null }>({ open: false, rule: null });
  const [history, setHistory] = useState<{ open: boolean; rule: AutomationRule | null }>({ open: false, rule: null });

  const toggleActive = useCallback(
    (rule: AutomationRule, isActive: boolean) =>
      updateRuleMut.mutate(
        { id: rule.id, payload: { isActive } },
        { onError: (e) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR'))) },
      ),
    [updateRuleMut, t],
  );

  const remove = useCallback(
    (rule: AutomationRule) =>
      deleteRuleMut.mutate(rule.id, { onError: (e) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR'))) }),
    [deleteRuleMut, t],
  );

  const onHistory = useCallback((rule: AutomationRule) => setHistory({ open: true, rule }), []);
  const onEdit = useCallback((rule: AutomationRule) => setEditor({ open: true, rule }), []);

  const columns = useAutomationRuleColumns({ onToggleActive: toggleActive, onHistory, onEdit, onRemove: remove });

  const helpContent = (
    <HelpPopoverContent>
      <HelpText>{t('SETTINGS.AUTOMATION.HELP_BODY')}</HelpText>
      <HelpExample caption={t('SETTINGS.AUTOMATION.HELP_EXAMPLE_INTRO')}>
        {[
          { badge: t('SETTINGS.AUTOMATION.HELP_WHEN_LABEL'), lines: [t('SETTINGS.AUTOMATION.HELP_WHEN')] },
          { badge: t('SETTINGS.AUTOMATION.HELP_IF_LABEL'), lines: [t('SETTINGS.AUTOMATION.HELP_IF')] },
          {
            badge: t('SETTINGS.AUTOMATION.HELP_THEN_LABEL'),
            lines: [t('SETTINGS.AUTOMATION.HELP_THEN_1'), t('SETTINGS.AUTOMATION.HELP_THEN_2')],
          },
        ].map((step) => (
          <div className="help-step" key={step.badge}>
            <span className="help-badge">{step.badge}</span>
            <span className="help-lines">
              {step.lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </span>
          </div>
        ))}
      </HelpExample>
      <HelpQuestion question={t('SETTINGS.AUTOMATION.HELP_Q_WHERE')}>
        {t('SETTINGS.AUTOMATION.HELP_A_WHERE')}
      </HelpQuestion>
      <HelpQuestion question={t('SETTINGS.AUTOMATION.HELP_Q_WHY')}>{t('SETTINGS.AUTOMATION.HELP_A_WHY')}</HelpQuestion>
    </HelpPopoverContent>
  );

  if (isLoading) {
    return (
      <div className={className}>
        <Spin className="page-spin" />
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="page-header">
        <Popover trigger="hover" placement="bottomLeft" content={helpContent}>
          <div className={'automation-info'}>
            <Icon icon={['fas', 'bolt']} color={colors.green} size={'sm'} className={'icon-wrapper'} />
            {t('SETTINGS.AUTOMATION.HELP_TITLE')}
          </div>
        </Popover>
        <Button
          type="primary"
          icon={<Icon icon={['fas', 'plus']} />}
          onClick={() => setEditor({ open: true, rule: null })}
        >
          {t('SETTINGS.AUTOMATION.NEW')}
        </Button>
      </div>

      {isError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Panel>
        {rules.length === 0 ? (
          <EmptyState fill icon={['fas', 'bolt']} title={t('EMPTY.AUTOMATION.TITLE')} description={t('EMPTY.AUTOMATION.DESC')} />
        ) : (
          <Table rowKey="id" dataSource={rules} columns={columns} pagination={{ hideOnSinglePage: true }} />
        )}
      </Panel>

      <RuleEditorModal
        visible={editor.open}
        rule={editor.rule}
        onClose={() => setEditor({ open: false, rule: null })}
      />
      <AutomationExecutionsDrawer
        open={history.open}
        rule={history.rule}
        onClose={() => setHistory({ open: false, rule: null })}
      />
    </div>
  );
};

const HelpPopoverContent = styled.div`
  width: 340px;

  .intro {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0 0 14px;
  }

  .example-box {
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 12px 14px;
  }

  .example-caption {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: ${colors.grey};
    margin-bottom: 10px;
  }

  .help-step {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 5px 0;
  }

  .help-badge {
    flex: 0 0 auto;
    width: 54px;
    text-align: center;
    padding: 2px 0;
    border-radius: 6px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    font-weight: 800;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }

  .help-lines {
    flex: 1;
    color: ${colors.blue};
    font-size: 13px;
    line-height: 1.6;
  }

  .question-block {
    margin-top: 14px;
  }

  .question-title {
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 4px;
  }

  .question-text {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0;
  }
`;

const AutomationPageStyled = styled(AutomationPage)`
  ${recruitmentTable}

  .page-spin {
    display: block;
    margin: 40px auto;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .error-alert {
    margin-bottom: 12px;
  }
  
  .automation-info {
    display: flex;
    align-items: center;
    background: white;
    padding: 5px 10px 5px 5px;
    border-radius: 7px;
    color: ${colors.green};
    font-weight: bold;
    cursor: default;
    
    .icon-wrapper {
      padding: 7px 5px;
      border-radius: 5px;
      margin-right: 7px;
      background: ${colors.greenExtraLight};
    }
  } 
`;

export default AutomationPageStyled;
