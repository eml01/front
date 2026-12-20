import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import { FormSelect } from '@/pages/app/components/form';
import { Form, Input, Modal, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  visible: boolean;
  candidateName: string;
  submitting: boolean;
  onAttach: (jobId: string, notes?: string) => void;
  onClose: () => void;
};

type AttachForm = {
  jobId?: string;
  notes?: string;
};

const AttachToJobModal: React.FC<Props> = ({ visible, candidateName, submitting, onAttach, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<AttachForm>();
  const { data, isError } = useJobs({ status: 'published', perPage: 100 });
  const jobs = data?.jobs ?? [];

  useEffect(() => {
    if (isError) message.error(t('COMMON.LOAD_ERROR'));
  }, [isError, t]);

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({ jobId: undefined, notes: '' });
  }, [visible, form]);

  const handleOk = () => {
    const { jobId, notes } = form.getFieldsValue();
    if (!jobId) {
      message.error(t('TALENT_POOL.SELECT_JOB'));
      return;
    }
    onAttach(jobId, notes?.trim() || undefined);
  };

  return (
    <Modal
      visible={visible}
      title={`${t('TALENT_POOL.ATTACH_TO_JOB')} — ${candidateName}`}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('TALENT_POOL.ATTACH_TO_JOB')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormSelect
          name="jobId"
          label={t('TALENT_POOL.JOB')}
          required
          placeholder={t('TALENT_POOL.SELECT_JOB')}
          selectProps={{
            allowClear: false,
            optionFilterProp: 'label',
            options: jobs.map((j) => ({ value: j.id, label: j.title })),
          }}
        />
        <Form.Item name="notes" label={t('TALENT_POOL.COL_NOTES')}>
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AttachToJobModal;
