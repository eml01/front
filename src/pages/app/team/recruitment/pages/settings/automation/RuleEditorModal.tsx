import Icon from '@/components/icon/Icon';
import {
  AutomationActionType,
  AutomationRule,
  AutomationTrigger,
  APPLICATION_SOURCES,
} from '@/pages/app/team/recruitment/types';
import {
  useAutomationFormOptions,
  useSaveAutomationRule,
} from '@/pages/app/team/recruitment/hooks/useAutomationRules';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect, FormSwitch } from '@/pages/app/components/form';
import { Alert, Button, Form, Input, InputNumber, Modal, Select, message } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { optionsFor } from '@/pages/app/team/recruitment/utils/automation';
import { ACTION_CONFIG, TRIGGER_CONDITIONS, requiredKeysFor } from './automationSchema';

const { Option } = Select;

const TRIGGERS = (Object.keys(TRIGGER_CONDITIONS) as AutomationTrigger[]).filter(
  (tr) => tr !== 'offer_accepted' && tr !== 'offer_declined',
);
const ACTION_TYPES = Object.keys(ACTION_CONFIG) as AutomationActionType[];

type ActionRow = {
  key: string;
  id?: string;
  type: AutomationActionType;
  config: Record<string, unknown>;
};

type RuleForm = {
  name: string;
  trigger: AutomationTrigger;
  isActive: boolean;
};

type Props = {
  visible: boolean;
  rule: AutomationRule | null;
  onClose: () => void;
};

const RuleEditorModal: React.FC<Props> = ({ visible, rule, onClose }) => {
  const { t } = useTranslation('recruitment');
  const saveMutation = useSaveAutomationRule();
  const isEditing = rule != null;

  const [form] = Form.useForm<RuleForm>();
  const trigger = (Form.useWatch('trigger', form) as AutomationTrigger | undefined) ?? TRIGGERS[0];
  const prevTrigger = useRef<AutomationTrigger | null>(null);
  const initialized = useRef(false);

  const [conditions, setConditions] = useState<Record<string, unknown>>({});
  const [rows, setRows] = useState<ActionRow[]>([]);
  const { data: options, isError: optionsError } = useAutomationFormOptions(visible);

  useEffect(() => {
    if (!visible) {
      initialized.current = false;
      return;
    }
    form.setFieldsValue({
      name: rule?.name ?? '',
      trigger: rule?.trigger ?? TRIGGERS[0],
      isActive: rule?.isActive ?? true,
    });
    setConditions(rule?.triggerConditions ?? {});
    setRows((rule?.actions ?? []).map((a, i) => ({ key: `a-${i}`, id: a.id, type: a.type, config: a.config ?? {} })));
    prevTrigger.current = rule?.trigger ?? TRIGGERS[0];
    initialized.current = false;
  }, [visible, rule, form]);

  useEffect(() => {
    if (!visible) return;
    if (!initialized.current) {
      if (trigger === prevTrigger.current) initialized.current = true;
      return;
    }
    if (trigger !== prevTrigger.current) {
      setConditions({});
      prevTrigger.current = trigger;
    }
  }, [trigger, visible]);

  const addRow = () => setRows((prev) => [...prev, { key: `a-${Date.now()}`, type: 'send_email', config: {} }]);
  const setRowType = (key: string, type: AutomationActionType) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, type, config: {} } : r)));
  const removeRow = (key: string) => setRows((prev) => prev.filter((r) => r.key !== key));

  const renderField = (field: ConfigField, value: unknown, onChange: (key: string, v: unknown) => void) => {
    const label = t(field.labelKey) + (field.required ? ' *' : '');
    if (field.control === 'number') {
      return (
        <Form.Item className="field-item" key={field.key} label={label}>
          <InputNumber
            className="full-input-number"
            min={0}
            value={value as number | undefined}
            onChange={(v) => onChange(field.key, v ?? undefined)}
          />
        </Form.Item>
      );
    }
    if (field.control === 'text') {
      return (
        <Form.Item className="field-item" key={field.key} label={label}>
          <Input value={(value as string) ?? ''} onChange={(e) => onChange(field.key, e.target.value || undefined)} />
        </Form.Item>
      );
    }
    const selectOptions =
      field.control === 'source'
        ? APPLICATION_SOURCES.map((s) => ({ value: s, label: t(`SOURCES.${s.toUpperCase()}`) }))
        : optionsFor(field.control, options);
    return (
      <Form.Item className="field-item" key={field.key} label={label}>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          value={(value as string) ?? undefined}
          onChange={(v) => onChange(field.key, v ?? undefined)}
          options={selectOptions}
        />
      </Form.Item>
    );
  };

  const save = async () => {
    let values: RuleForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const missing = rows.some((r) => requiredKeysFor(r.type).some((k) => r.config[k] == null || r.config[k] === ''));
    if (missing) {
      message.error(t('SETTINGS.AUTOMATION.MISSING_CONFIG'));
      return;
    }
    saveMutation.mutate(
      { values, rule, conditions, actions: rows },
      {
        onSuccess: (actionErrors) => {
          if (actionErrors.length) message.warning(apiErrorMessage(actionErrors[0], t('COMMON.SAVE_ERROR')));
          onClose();
        },
        onError: (e) => {
          applyFieldErrors(form, e);
          message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
        },
      },
    );
  };

  return (
    <RuleEditorModalStyled
      title={isEditing ? t('SETTINGS.AUTOMATION.EDIT') : t('SETTINGS.AUTOMATION.NEW')}
      visible={visible}
      onCancel={onClose}
      onOk={save}
      confirmLoading={saveMutation.isLoading}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        {optionsError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}
        <FormInput name="name" label={t('SETTINGS.AUTOMATION.RULE_NAME')} required size="middle" />
        <FormSelect
          name="trigger"
          label={t('SETTINGS.AUTOMATION.TRIGGER_LABEL')}
          required
          size="middle"
          selectProps={{ allowClear: false, showSearch: false }}
        >
          {TRIGGERS.map((tr) => (
            <Option key={tr} value={tr}>
              {t(`AUTOMATION_TRIGGER.${tr.toUpperCase()}`, tr)}
            </Option>
          ))}
        </FormSelect>
        {TRIGGER_CONDITIONS[trigger].length > 0 && (
          <>
            <div className="conditions-label">{t('SETTINGS.AUTOMATION.CONDITIONS_LABEL')}</div>
            {TRIGGER_CONDITIONS[trigger].map((f) =>
              renderField(f, conditions[f.key], (key, v) => setConditions((prev) => ({ ...prev, [key]: v }))),
            )}
          </>
        )}
        <FormSwitch name="isActive" label={t('COMMON.ACTIVE')} />
        <Form.Item label={t('SETTINGS.AUTOMATION.COL_ACTIONS')}>
          {rows.map((r) => (
            <div className="action-row-wrap" key={r.key}>
              <div className="action-row-header">
                <Select
                  className="flex-select"
                  value={r.type}
                  onChange={(v) => setRowType(r.key, v as AutomationActionType)}
                  options={ACTION_TYPES.map((a) => ({ value: a, label: t(`AUTOMATION_ACTION.${a.toUpperCase()}`, a) }))}
                />
                <Button icon={<Icon icon={['fas', 'trash-can']} />} onClick={() => removeRow(r.key)} />
              </div>
              <div className="action-config-wrap">
                {ACTION_CONFIG[r.type].map((f) =>
                  renderField(f, r.config[f.key], (key, v) =>
                    setRows((prev) =>
                      prev.map((row) => (row.key === r.key ? { ...row, config: { ...row.config, [key]: v } } : row)),
                    ),
                  ),
                )}
                {r.type === 'create_task' && (
                  <div className="task-hint">{t('SETTINGS.AUTOMATION.CREATE_TASK_HINT')}</div>
                )}
              </div>
            </div>
          ))}
          <Button className="full-width-button" type="dashed" icon={<Icon icon={['fas', 'plus']} />} onClick={addRow}>
            {t('SETTINGS.AUTOMATION.ADD_ACTION')}
          </Button>
        </Form.Item>
      </Form>
    </RuleEditorModalStyled>
  );
};

const RuleEditorModalStyled = styled(Modal)`
  .error-alert {
    margin-bottom: 12px;
  }

  .field-item {
    margin-bottom: 8px;
  }

  .full-input-number {
    width: 100%;
  }

  .conditions-label {
    font-weight: 600;
    margin: 4px 0 8px;
  }

  .action-row-wrap {
    margin-bottom: 8px;
  }

  .action-row-header {
    display: flex;
    gap: 8px;
    margin-bottom: 4px;
  }

  .flex-select {
    flex: 1;
  }

  .action-config-wrap {
    padding-left: 4px;
  }

  .task-hint {
    color: ${colors.grey};
    font-size: 12px;
    margin-bottom: 8px;
  }

  .full-width-button {
    width: 100%;
  }
`;

export default RuleEditorModal;
