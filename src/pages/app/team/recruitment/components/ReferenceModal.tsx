import { Reference, ReferenceStatus } from '@/pages/app/team/recruitment/types';
import { useCreateReference, useUpdateReference } from '@/pages/app/team/recruitment/hooks/useApplications';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect } from '@/pages/app/components/form';
import { Form, Input, Modal, Select, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Option } = Select;
const { TextArea } = Input;

type Props = {
  visible: boolean;
  applicationId: string;
  reference: Reference | null;
  onClose: () => void;
};

type RefForm = {
  name: string;
  relationship: string;
  email: string;
  phone: string;
  company: string;
  position: string;
  status: ReferenceStatus;
  feedback: string;
};

const ReferenceModal: React.FC<Props> = ({ visible, applicationId, reference, onClose }) => {
  const { t } = useTranslation('recruitment');
  const createReference = useCreateReference();
  const updateReference = useUpdateReference();
  const [form] = Form.useForm<RefForm>();
  const isEditing = reference != null;
  const STATUSES: ReferenceStatus[] = ['pending', 'contacted', 'completed', 'declined'];

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({
      name: reference?.name ?? '',
      relationship: reference?.relationship ?? '',
      email: reference?.email ?? '',
      phone: reference?.phone ?? '',
      company: reference?.company ?? '',
      position: reference?.position ?? '',
      status: reference?.status ?? 'pending',
      feedback: reference?.feedback ?? '',
    });
  }, [visible, reference, form]);

  const handleOk = async () => {
    let values: RefForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const base = {
      name: values.name.trim(),
      relationship: values.relationship.trim() || undefined,
      email: values.email.trim() || undefined,
      phone: values.phone.trim() || undefined,
      company: values.company.trim() || undefined,
      position: values.position.trim() || undefined,
    };
    const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));
    const onSuccess = () => {
      message.success(t('COMMON.SAVE'));
      onClose();
    };
    if (reference) {
      updateReference.mutate(
        {
          id: applicationId,
          referenceId: reference.id,
          payload: { ...base, status: values.status, feedback: values.feedback.trim() || null },
        },
        { onSuccess, onError },
      );
    } else {
      createReference.mutate({ id: applicationId, payload: base }, { onSuccess, onError });
    }
  };

  return (
    <Modal
      visible={visible}
      title={isEditing ? t('REFERENCE.TITLE_EDIT') : t('REFERENCE.TITLE_NEW')}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      confirmLoading={createReference.isLoading || updateReference.isLoading}
      onOk={handleOk}
      onCancel={onClose}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput name="name" label={t('REFERENCE.NAME')} required />
        <Row>
          <FormInput name="relationship" label={t('REFERENCE.RELATIONSHIP')} />
          <FormInput name="company" label={t('REFERENCE.COMPANY')} />
        </Row>
        <Row>
          <FormInput name="email" label={t('REFERENCE.EMAIL')} />
          <FormInput name="phone" label={t('REFERENCE.PHONE')} />
        </Row>
        <FormInput name="position" label={t('REFERENCE.POSITION')} />
        {isEditing && (
          <>
            <FormSelect name="status" label={t('REFERENCE.STATUS')} selectProps={{ allowClear: false }}>
              {STATUSES.map((s) => (
                <Option key={s} value={s}>
                  {t(`REFERENCE_STATUS.${s.toUpperCase()}`)}
                </Option>
              ))}
            </FormSelect>
            <Form.Item name="feedback" label={t('REFERENCE.FEEDBACK')}>
              <TextArea rows={3} maxLength={2000} />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
};

const Row = styled.div`
  display: flex;
  gap: 12px;

  & > * {
    flex: 1;
  }
`;

export default ReferenceModal;
