import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import { ManualApplicationPayload } from '@/pages/app/team/recruitment/types/applications';
import { FormSelect } from '@/pages/app/components/form';
import { Form, Input, Modal, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  visible: boolean;
  submitting: boolean;
  onCreate: (payload: ManualApplicationPayload) => void;
  onClose: () => void;
};

type CandidateForm = {
  jobId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  languageId?: string;
  message?: string;
};

const trimmed = (value?: string): string | undefined => value?.trim() || undefined;

/**
 * Someone who applied by email or handed in a CV at the counter. They join the
 * job's entry stage like any other applicant, tagged as entered by hand.
 */
const AddCandidateModal: React.FC<Props> = ({ visible, submitting, onCreate, onClose }) => {
  const { t, i18n } = useTranslation('recruitment');
  const [form] = Form.useForm<CandidateForm>();
  const { data, isError } = useJobs({ status: 'published', perPage: 100 });
  const jobs = data?.jobs ?? [];

  useEffect(() => {
    if (isError) message.error(t('COMMON.LOAD_ERROR'));
  }, [isError, t]);

  useEffect(() => {
    if (!visible) return;
    form.resetFields();
    // Most candidates read the same language as the office adding them; the
    // recruiter can still change it, and it decides the language of every
    // email the candidate receives.
    const uiLanguage = CONTENT_LANGUAGES.find((l) => l.code === i18n.language.slice(0, 2));
    form.setFieldsValue({ languageId: uiLanguage?.id });
  }, [visible, form, i18n.language]);

  const handleOk = async () => {
    let values: CandidateForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    onCreate({
      jobId: values.jobId as string,
      firstName: (values.firstName as string).trim(),
      lastName: (values.lastName as string).trim(),
      email: (values.email as string).trim(),
      phone: trimmed(values.phone),
      languageId: values.languageId,
      message: trimmed(values.message),
    });
  };

  return (
    <Modal
      visible={visible}
      title={t('CANDIDATES.ADD')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.ADD')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormSelect
          name="jobId"
          label={t('CANDIDATES.ADD_JOB')}
          required
          placeholder={t('CANDIDATES.ADD_JOB_PLACEHOLDER')}
          selectProps={{
            allowClear: false,
            showSearch: true,
            optionFilterProp: 'label',
            options: jobs.map((j) => ({ value: j.id, label: j.title })),
          }}
        />
        <Form.Item name="firstName" label={t('PUBLIC.FIRST_NAME')} rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="lastName" label={t('PUBLIC.LAST_NAME')} rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label={t('PUBLIC.EMAIL')} rules={[{ required: true }, { type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="phone" label={t('PUBLIC.PHONE')}>
          <Input />
        </Form.Item>
        <FormSelect
          name="languageId"
          label={t('CANDIDATES.ADD_LANGUAGE')}
          selectProps={{
            allowClear: false,
            options: CONTENT_LANGUAGES.map((l) => ({
              value: l.id,
              label: t(`LANGUAGES.${l.code.toUpperCase()}`, l.label),
            })),
          }}
        />
        <Form.Item name="message" label={t('CANDIDATES.ADD_MESSAGE')} extra={t('CANDIDATES.ADD_MESSAGE_HINT')}>
          <Input.TextArea rows={3} maxLength={5000} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddCandidateModal;
