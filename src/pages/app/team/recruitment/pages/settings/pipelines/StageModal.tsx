import { PipelineStage, StageType } from '@/pages/app/team/recruitment/types';
import { StageWritePayload } from '@/pages/app/team/recruitment/types/pipelines';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect, FormSwitch } from '@/pages/app/components/form';
import { Form, Modal, Select, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';

const { Option } = Select;

type StageModalProps = {
  visible: boolean;
  stage: PipelineStage | null;
  nextOrder: number;
  submitting: boolean;
  onSubmit: (payload: StageWritePayload, stageId: string | undefined, callbacks: MutationCallbacks) => void;
  onClose: () => void;
};

type StageForm = {
  name: string;
  color: string;
  isDefault: boolean;
  requiresScorecard: boolean;
  type: StageType;
};

const DEFAULT_COLOR = '#7f8894';

const StageModal: React.FC<StageModalProps> = ({ visible, stage, nextOrder, submitting, onSubmit, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<StageForm>();
  const color = Form.useWatch('color', form);
  const isEditing = stage != null;
  const STAGE_TYPES: StageType[] = ['none', 'hired', 'rejected'];

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({
      name: stage?.name ?? '',
      color: stage?.color ?? DEFAULT_COLOR,
      isDefault: stage?.isDefault ?? false,
      requiresScorecard: stage?.requiresScorecard ?? false,
      type: stage?.type ?? 'none',
    });
  }, [visible, stage, form]);

  const handleOk = async () => {
    let values: StageForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const payload: StageWritePayload = {
      name: values.name.trim(),
      order: stage?.order ?? nextOrder,
      color: values.color,
      isDefault: values.isDefault,
      requiresScorecard: values.requiresScorecard,
      type: values.type,
    };
    onSubmit(payload, stage?.id, {
      onSuccess: onClose,
      onError: (e) => {
        applyFieldErrors(form, e);
        message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
      },
    });
  };

  return (
    <StageModalStyled
      visible={visible}
      title={isEditing ? t('SETTINGS.PIPELINES.EDIT_STAGE') : t('SETTINGS.PIPELINES.NEW_STAGE')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput
          name="name"
          label={t('SETTINGS.PIPELINES.FORM_NAME')}
          required
          inputProps={{ autoFocus: true }}
        />
        <Form.Item label={t('SETTINGS.PIPELINES.FORM_COLOR')}>
          <span className="color-picker-row">
            <Form.Item name="color" noStyle>
              <input className="color-input" type="color" />
            </Form.Item>
            <span className="color-hex">{color}</span>
          </span>
        </Form.Item>
        <FormSwitch name="isDefault" label={t('SETTINGS.PIPELINES.FORM_IS_DEFAULT')} />
        <FormSelect
          name="type"
          label={t('SETTINGS.PIPELINES.FORM_TYPE')}
          formItemProps={{ extra: t('SETTINGS.PIPELINES.FORM_TYPE_HINT') }}
          selectProps={{ allowClear: false }}
        >
          {STAGE_TYPES.map((st) => (
            <Option key={st} value={st}>
              {t(`STAGE_TYPE.${st.toUpperCase()}`)}
            </Option>
          ))}
        </FormSelect>
      </Form>
    </StageModalStyled>
  );
};

const StageModalStyled = styled(Modal)`
  .color-picker-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .color-input {
    width: 44px;
    height: 32px;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
  }

  .color-hex {
    color: ${colors.grey};
    font-family: monospace;
  }
`;

export default StageModal;
