import { EmailTemplateType } from '@/pages/app/team/recruitment/types';
import { EmailTemplateWritePayload } from '@/pages/app/team/recruitment/types/emailTemplates';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect } from '@/pages/app/components/form';
import { Form, Input, Modal, Select, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const { Option } = Select;

type EmailTemplateForm = {
  name: string;
  type: EmailTemplateType;
  subject: string;
  bodyHtml: string;
};

type Props = {
  visible: boolean;
  submitting: boolean;
  onCreate: (payload: EmailTemplateWritePayload, callbacks: MutationCallbacks) => void;
  onClose: () => void;
};

const EmailTemplateCreateModal: React.FC<Props> = ({ visible, submitting, onCreate, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<EmailTemplateForm>();
  const TYPES: EmailTemplateType[] = [
    'application_received',
    'interview_invitation',
    'rejection',
    'reminder',
    'custom',
  ];

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({ name: '', type: 'custom', subject: '', bodyHtml: '' });
  }, [visible, form]);

  const handleOk = async () => {
    let values: EmailTemplateForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    onCreate(
      {
        name: values.name.trim(),
        type: values.type,
        subject: values.subject.trim(),
        bodyHtml: values.bodyHtml,
      },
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
      title={t('SETTINGS.EMAIL_TEMPLATES.NEW')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.CREATE')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput name="name" label={t('SETTINGS.EMAIL_TEMPLATES.NAME')} required inputProps={{ autoFocus: true }} />
        <FormSelect
          name="type"
          label={t('SETTINGS.EMAIL_TEMPLATES.TYPE')}
          required
          selectProps={{ allowClear: false }}
        >
          {TYPES.map((ty) => (
            <Option key={ty} value={ty}>
              {t(`EMAIL_TEMPLATE_TYPE.${ty.toUpperCase()}`, ty)}
            </Option>
          ))}
        </FormSelect>
        <FormInput name="subject" label={t('SETTINGS.EMAIL_TEMPLATES.SUBJECT')} required />
        <Form.Item name="bodyHtml" label={t('SETTINGS.EMAIL_TEMPLATES.BODY')} rules={[{ required: true }]}>
          <Input.TextArea rows={5} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default EmailTemplateCreateModal;
