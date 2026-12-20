import { ScorecardCriterion } from '@/pages/app/team/recruitment/types';
import { CriterionWritePayload } from '@/pages/app/team/recruitment/types/scorecardCriteria';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput } from '@/pages/app/components/form';
import { Form, Input, Modal, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const { TextArea } = Input;

type CriterionForm = {
  name: string;
  description: string;
};

type Props = {
  visible: boolean;
  criterion: ScorecardCriterion | null;
  nextOrder: number;
  submitting: boolean;
  onSubmit: (payload: CriterionWritePayload, id: string | undefined, callbacks: MutationCallbacks) => void;
  onClose: () => void;
};

const CriterionModal: React.FC<Props> = ({ visible, criterion, nextOrder, submitting, onSubmit, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<CriterionForm>();

  useEffect(() => {
    if (!visible) return;
    form.setFieldsValue({
      name: criterion?.name ?? '',
      description: criterion?.description ?? '',
    });
  }, [visible, criterion, form]);

  const handleOk = async () => {
    let values: CriterionForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    onSubmit(
      {
        name: values.name.trim(),
        description: values.description.trim() || null,
        order: criterion?.order ?? nextOrder,
      },
      criterion?.id,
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
      title={criterion ? t('COMMON.EDIT') : t('SETTINGS.SCORECARDS.ADD_CRITERION')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.SAVE')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormInput name="name" label={t('SETTINGS.SCORECARDS.CRITERION_NAME')} required />
        <Form.Item name="description" label={t('SETTINGS.SCORECARDS.CRITERION_DESCRIPTION')}>
          <TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CriterionModal;
