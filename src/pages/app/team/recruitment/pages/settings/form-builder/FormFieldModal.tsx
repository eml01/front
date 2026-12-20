import { FormField, FormFieldType } from '@/pages/app/team/recruitment/types';
import { FormFieldWritePayload } from '@/pages/app/team/recruitment/types/formFields';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect, FormSwitch } from '@/pages/app/components/form';
import { Form, Input, Modal, Select, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { TextArea } = Input;
const { Option } = Select;

type FieldForm = {
  label: string;
  type: FormFieldType;
  isRequired: boolean;
  isVisible: boolean;
  optionsText: string;
};

type Props = {
  visible: boolean;
  field: FormField | null;
  nextOrder: number;
  submitting: boolean;
  onSubmit: (payload: FormFieldWritePayload, id: string | undefined, callbacks: MutationCallbacks) => void;
  onClose: () => void;
};

const FormFieldModal: React.FC<Props> = ({ visible, field, nextOrder, submitting, onSubmit, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<FieldForm>();
  const FIELD_TYPES: FormFieldType[] = [
    'text',
    'textarea',
    'email',
    'number',
    'dropdown',
    'multiselect',
    'checkbox',
    'date',
    'file',
  ];
  const OPTION_TYPES: FormFieldType[] = ['dropdown', 'multiselect'];
  const type = Form.useWatch('type', form);
  const showOptions = !!type && OPTION_TYPES.includes(type);

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({
      label: field?.label ?? '',
      type: field?.type ?? 'text',
      isRequired: field?.isRequired ?? false,
      isVisible: field?.isVisible ?? true,
      optionsText: field?.options ? field.options.map((o) => o.label).join('\n') : '',
    });
  }, [visible, field, form]);

  const handleOk = async () => {
    let values: FieldForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const options = OPTION_TYPES.includes(values.type)
      ? values.optionsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l, order) => ({ label: l, value: l, order }))
      : undefined;
    onSubmit(
      {
        label: values.label.trim(),
        type: values.type,
        order: field?.order ?? nextOrder,
        isRequired: values.isRequired,
        isVisible: values.isVisible,
        options,
      },
      field?.id,
      {
        onSuccess: onClose,
        onError: (e) => {
          applyFieldErrors(form, e);
          message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
        },
      },
    );
  };

  return (
    <Modal
      visible={visible}
      title={field ? t('SETTINGS.FORM_BUILDER.EDIT_FIELD') : t('SETTINGS.FORM_BUILDER.NEW_FIELD')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput
          name="label"
          label={t('SETTINGS.FORM_BUILDER.FIELD_LABEL')}
          required
          formItemProps={{ extra: t('SETTINGS.FORM_BUILDER.FIELD_LABEL_HINT') }}
        />
        <FormSelect name="type" label={t('SETTINGS.FORM_BUILDER.COL_TYPE')} selectProps={{ allowClear: false }}>
          {FIELD_TYPES.map((ty) => (
            <Option key={ty} value={ty}>
              {t(`FORM_FIELD_TYPE.${ty.toUpperCase()}`, ty)}
            </Option>
          ))}
        </FormSelect>
        <SwitchRow>
          <FormSwitch name="isRequired" label={t('SETTINGS.FORM_BUILDER.COL_REQUIRED')} />
          <FormSwitch name="isVisible" label={t('SETTINGS.FORM_BUILDER.COL_VISIBLE')} />
        </SwitchRow>
        {showOptions && (
          <Form.Item
            name="optionsText"
            label={t('SETTINGS.FORM_BUILDER.FIELD_OPTIONS')}
            extra={t('SETTINGS.FORM_BUILDER.OPTIONS_HINT')}
          >
            <TextArea rows={4} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

const SwitchRow = styled.div`
  display: flex;
  gap: 32px;
`;

export default FormFieldModal;
