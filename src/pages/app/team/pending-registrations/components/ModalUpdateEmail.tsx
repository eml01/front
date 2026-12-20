import React, { useEffect } from 'react';
import { Button, Checkbox, Form, Input, message, Modal } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { handleError } from '@/utils';
import { useUpdateRegistrationEmail } from '../hooks';
import { V4PendingRegistration } from '../types';

type Props = {
  className?: string;
  registration: V4PendingRegistration;
  visible: boolean;
  onClose: () => void;
};

const ModalUpdateEmail: React.FC<Props> = ({ className, registration, visible, onClose }) => {
  const { t } = useTranslation();
  const [form] = useForm();

  useEffect(() => {
    form.resetFields();
  }, [visible, registration]);

  const onError = (error: any) => {
    if (error?.status === 422 && error.response?.errors?.email) {
      form.setFields([{ name: 'email', errors: error.response.errors.email }]);
    } else if (error?.status === 403) {
      message.error(t('USERS.PENDING_REGISTRATIONS.ALREADY_COMPLETED'));
    } else {
      handleError(error);
    }
  };

  const { updateEmail, isUpdating } = useUpdateRegistrationEmail(onClose, onError);

  const onFinish = (values: any) => {
    updateEmail({
      hash: registration.hash,
      email: values.email,
      sendInvitation: !!values.sendInvitation,
    });
  };

  return (
    <Modal
      className={className}
      visible={visible}
      footer={null}
      onCancel={onClose}
      title={t('pending-registrations.actions.set-email')}
    >
      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ sendInvitation: true }}>
        <Form.Item name="email" label={t('GLOBAL.EMAIL')} rules={[{ required: true }, { type: 'email' }]}>
          <Input type="email" placeholder={t('GLOBAL.EMAIL')} size="large" />
        </Form.Item>
        <Form.Item name="sendInvitation" valuePropName="checked">
          <Checkbox>{t('pending-registrations.messages.send-registration-link')}</Checkbox>
        </Form.Item>
        <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
          <Button
            loading={isUpdating}
            disabled={isUpdating}
            type="primary"
            htmlType="submit"
            style={{ marginRight: '10px' }}
          >
            {t('GLOBAL.SAVE')}
          </Button>
          <Button type="default" className="grey" onClick={onClose}>
            {t('GLOBAL.CANCEL')}
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ModalUpdateEmail;
