import { Pipeline } from '@/pages/app/team/recruitment/types';
import { PipelineWritePayload } from '@/pages/app/team/recruitment/types/pipelines';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSwitch } from '@/pages/app/components/form';
import { Form, Modal, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  visible: boolean;
  pipeline: Pipeline | null;
  submitting: boolean;
  onSubmit: (payload: PipelineWritePayload, id: string | undefined, callbacks: MutationCallbacks) => void;
  onClose: () => void;
};

type PipelineForm = {
  name: string;
  isDefault: boolean;
  isActive: boolean;
};

const PipelineModal: React.FC<Props> = ({ visible, pipeline, submitting, onSubmit, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<PipelineForm>();

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({
      name: pipeline?.name ?? '',
      isDefault: pipeline?.isDefault ?? false,
      isActive: pipeline?.isActive ?? true,
    });
  }, [visible, pipeline, form]);

  const handleOk = async () => {
    let values: PipelineForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    onSubmit({ name: values.name.trim(), isDefault: values.isDefault, isActive: values.isActive }, pipeline?.id, {
      onSuccess: onClose,
      onError: (e) => {
        applyFieldErrors(form, e);
        message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
      },
    });
  };

  return (
    <Modal
      visible={visible}
      title={pipeline ? t('SETTINGS.PIPELINES.EDIT_PIPELINE') : t('SETTINGS.PIPELINES.NEW_PIPELINE')}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      confirmLoading={submitting}
      onOk={handleOk}
      onCancel={onClose}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput name="name" label={t('SETTINGS.PIPELINES.PIPELINE_NAME')} required />
        <SwitchRow>
          <FormSwitch name="isDefault" label={t('SETTINGS.PIPELINES.IS_DEFAULT')} />
          <FormSwitch name="isActive" label={t('SETTINGS.PIPELINES.IS_ACTIVE')} />
        </SwitchRow>
      </Form>
    </Modal>
  );
};

const SwitchRow = styled.div`
  display: flex;
  gap: 32px;
`;

export default PipelineModal;
