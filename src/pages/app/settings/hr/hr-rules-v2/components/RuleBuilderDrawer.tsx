import { Button, Drawer, Form, Input, message, Select, Space, Switch, Tag, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { RULE_TYPES } from '../constants';
import { IHrRuleV2, IHrRuleV2Action, IHrRuleV2Condition, IHrRuleV2Payload, RuleType } from '../types';
import ActionRow from './ActionRow';
import ConditionRow from './ConditionRow';

type RuleSeed = IHrRuleV2 | IHrRuleV2Payload;

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: IHrRuleV2Payload) => Promise<unknown>;
  initial?: RuleSeed | null;
}

const emptyCondition: IHrRuleV2Condition = {
  group_id: 0,
  position: 0,
  condition_type: 'duration_day',
  operator: 'gt',
  value_json: {},
};

const emptyAction: IHrRuleV2Action = {
  position: 0,
  action_type: 'apply_code',
  hr_timesheet_code_id: null,
  scope: 'full_shift',
  params_json: null,
};

const RuleBuilderDrawer: React.FC<Props> = ({ visible, onClose, onSubmit, initial }) => {
  const { t } = useTranslation();
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [type, setType] = useState<RuleType>('both');
  const [active, setActive] = useState<boolean>(true);
  const [stopOnMatch, setStopOnMatch] = useState<boolean>(false);
  const [scopeUserId, setScopeUserId] = useState<number | null>(null);
  const [conditions, setConditions] = useState<IHrRuleV2Condition[]>([{ ...emptyCondition }]);
  const [actions, setActions] = useState<IHrRuleV2Action[]>([{ ...emptyAction }]);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (initial) {
      setName(initial.name ?? '');
      setDescription(initial.description ?? '');
      setType(initial.type);
      setActive(initial.active ?? true);
      setStopOnMatch(initial.stop_on_match ?? false);
      setScopeUserId(initial.scope_user_id ?? null);
      setConditions(initial.conditions.length > 0 ? initial.conditions : [{ ...emptyCondition }]);
      setActions(initial.actions.length > 0 ? initial.actions : [{ ...emptyAction }]);
    } else {
      setName('');
      setDescription('');
      setType('both');
      setActive(true);
      setStopOnMatch(false);
      setScopeUserId(null);
      setConditions([{ ...emptyCondition }]);
      setActions([{ ...emptyAction }]);
    }
  }, [initial, visible]);

  const handleSubmit = () => {
    if (actions.length === 0) {
      message.error(t('HR.RULES_V2.AT_LEAST_ONE_ACTION', 'At least one action is required'));
      return;
    }

    const payload: IHrRuleV2Payload = {
      name: name || null,
      description: description || null,
      type,
      active,
      stop_on_match: stopOnMatch,
      scope_user_id: scopeUserId,
      conditions: conditions.map((c, i) => ({ ...c, position: i })),
      actions: actions.map((a, i) => ({ ...a, position: i })),
    };

    setSubmitting(true);
    onSubmit(payload)
      .then(() => onClose())
      .catch((err: { response?: { data?: { errors?: Record<string, string[]>; message?: string } } }) => {
        const errors = err.response?.data?.errors;
        const first = errors ? Object.values(errors).flat()[0] : err.response?.data?.message;
        message.error(first || t('HR.RULES_V2.SAVE_ERROR', 'Could not save rule'));
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <StyledDrawer
      title={initial && 'id' in initial ? t('HR.RULES_V2.EDIT_RULE', 'Edit rule') : t('HR.RULES_V2.NEW_RULE', 'New rule')}
      placement="right"
      width={900}
      onClose={onClose}
      visible={visible}
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>{t('GLOBAL.CANCEL')}</Button>
          <Button type="primary" loading={submitting} onClick={handleSubmit}>
            {t('GLOBAL.SAVE')}
          </Button>
        </Space>
      }
    >
      <Form layout="vertical" requiredMark={false}>
        <section className="section">
          <h3>{t('HR.RULES_V2.SECTION_BASICS', 'Basics')}</h3>

          <Form.Item label={t('GLOBAL.NAME', 'Name')}>
            <Input
              placeholder={t('HR.RULES_V2.NAME_PLACEHOLDER', 'e.g. Sat/Sun overtime for students')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Form.Item>

          <Form.Item label={t('GLOBAL.DESCRIPTION')}>
            <Input.TextArea
              placeholder={t('HR.RULES_V2.DESCRIPTION_PLACEHOLDER', 'Optional - what does this rule do?')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </Form.Item>

          <div className="settings-row">
            <Form.Item
              label={
                <Tooltip
                  title={t(
                    'HR.RULES_V2.TYPE_TOOLTIP',
                    'On which kind of timesheet line does this rule apply: planned shifts, clocking entries, or both.',
                  )}
                >
                  <span>{t('HR.RULES_V2.RULE_TYPE_LABEL', 'Type de prestation')}</span>
                </Tooltip>
              }
              style={{ marginBottom: 0 }}
            >
              <Select<RuleType> value={type} onChange={setType} style={{ minWidth: 180 }}>
                {RULE_TYPES.map((rt) => (
                  <Select.Option key={rt} value={rt}>
                    {t(`HR.RULES_V2.RULE_TYPES.${rt.toUpperCase()}`, rt)}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item
              label={
                <Tooltip
                  title={t(
                    'HR.RULES_V2.ACTIVE_TOOLTIP',
                    'When off, the rule is kept but ignored during evaluation.',
                  )}
                >
                  <span>{t('GLOBAL.ACTIVE', 'Active')}</span>
                </Tooltip>
              }
              style={{ marginBottom: 0 }}
            >
              <Switch checked={active} onChange={setActive} />
            </Form.Item>

            <Form.Item
              label={
                <Tooltip
                  title={t(
                    'HR.RULES_V2.STOP_ON_MATCH_TOOLTIP',
                    'When this rule matches, no further rule is evaluated for the current shift.',
                  )}
                >
                  <span>{t('HR.RULES_V2.STOP_ON_MATCH', 'Stop on match')}</span>
                </Tooltip>
              }
              style={{ marginBottom: 0 }}
            >
              <Switch checked={stopOnMatch} onChange={setStopOnMatch} />
            </Form.Item>
          </div>

          {scopeUserId !== null && (
            <Tag color="orange" style={{ marginTop: 8 }}>
              {t('HR.RULES_V2.SCOPE_USER', 'CCT 32bis - user-scoped')} #{scopeUserId}
            </Tag>
          )}
        </section>

        <section className="section">
          <header className="section-header">
            <h3>{t('HR.RULES_V2.CONDITIONS', 'Conditions (AND)')}</h3>
            <span className="hint">
              {t('HR.RULES_V2.CONDITIONS_HINT', 'A shift must satisfy all conditions to trigger the actions.')}
            </span>
          </header>

          <div className="rows">
            {conditions.map((c, i) => (
              <ConditionRow
                key={i}
                condition={c}
                onChange={(next) => setConditions((prev) => prev.map((x, j) => (j === i ? next : x)))}
                onRemove={() => setConditions((prev) => prev.filter((_, j) => j !== i))}
              />
            ))}
          </div>
          <Button
            type="dashed"
            block
            style={{ marginTop: 8 }}
            onClick={() => setConditions((prev) => [...prev, { ...emptyCondition }])}
          >
            + {t('HR.RULES_V2.ADD_CONDITION', 'Add condition')}
          </Button>
        </section>

        <section className="section">
          <header className="section-header">
            <h3>{t('HR.RULES_V2.ACTIONS', 'Actions')}</h3>
            <span className="hint">
              {t(
                'HR.RULES_V2.ACTIONS_HINT',
                'Codes applied to the matching shift. Use "exceeding hours only" for overtime add-ons.',
              )}
            </span>
          </header>

          <div className="rows">
            {actions.map((a, i) => (
              <ActionRow
                key={i}
                action={a}
                conditions={conditions}
                onChange={(next) => setActions((prev) => prev.map((x, j) => (j === i ? next : x)))}
                onRemove={() => setActions((prev) => prev.filter((_, j) => j !== i))}
              />
            ))}
          </div>
          <Button
            type="dashed"
            block
            style={{ marginTop: 8 }}
            onClick={() => setActions((prev) => [...prev, { ...emptyAction }])}
          >
            + {t('HR.RULES_V2.ADD_ACTION', 'Add action')}
          </Button>
        </section>
      </Form>
    </StyledDrawer>
  );
};

const StyledDrawer = styled(Drawer)`
  .ant-drawer-body {
    background: rgb(239, 239, 239);
    padding: 24px;
    /* The global antdesign.less adds margin-bottom: 90px to reserve room for
       the legacy absolute .actions-container footer. This drawer uses antd's
       native footer instead, so that margin just leaves an empty band. */
    margin-bottom: 0;
  }

  .section {
    background: #fff;
    border: 1px solid #eef0f3;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 16px;
  }

  .section h3 {
    font-size: 13px;
    font-weight: 600;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin: 0 0 12px 0;
  }

  .section-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 12px;
  }

  .section-header h3 {
    margin: 0;
  }

  .section-header .hint {
    color: #888;
    font-size: 12px;
  }

  .settings-row {
    display: flex;
    align-items: flex-end;
    gap: 28px;
    flex-wrap: wrap;
    padding-top: 4px;
  }

  .settings-row .ant-form-item {
    margin-bottom: 0;
  }

  .settings-row .ant-form-item-label > label {
    font-weight: 500;
  }

  .settings-row .ant-form-item-label > label::after {
    display: none;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ant-form-item {
    margin-bottom: 16px;
  }

  .ant-form-item-label > label {
    color: #555;
    font-weight: 500;
    font-size: 13px;
  }
`;

export default RuleBuilderDrawer;
