import React, { useEffect } from 'react';
import { Button, Form, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { useLinkRegistrationToUser } from '../hooks';
import { V4PendingRegistration } from '../types';

type Props = {
  className?: string;
  registration: V4PendingRegistration;
  visible: boolean;
  onClose: () => void;
  onLinked?: (recordId: string) => void;
};

const ModalLinkToUser: React.FC<Props> = ({ className, registration, visible, onClose, onLinked }) => {
  const { t } = useTranslation();
  const { users, loadingUsers } = useAppState();
  const [form] = useForm();

  useEffect(() => {
    form.resetFields();
  }, [visible, registration]);

  const { linkToUser, isLinking } = useLinkRegistrationToUser((recordId) => {
    onClose();
    onLinked?.(recordId);
  });

  const onFinish = (values: any) => {
    linkToUser({
      hash: registration.hash,
      recordId: values.recordId,
    });
  };

  return (
    <Modal
      className={className}
      visible={visible}
      onCancel={onClose}
      title={t('SELF_SERVICE.ACTIONS.LINK_TO_USER')}
      footer={null}
    >
      <span className="description">{t('pending-registrations.messages.link-description')}</span>
      <Form form={form} layout="vertical" onFinish={onFinish} className="form">
        <Form.Item name="recordId" label={t('GLOBAL.USER')} rules={[{ required: true }]}>
          <Select
            size="large"
            placeholder={t('GLOBAL.USER')}
            optionFilterProp="label"
            loading={loadingUsers}
            disabled={loadingUsers}
            showSearch
            options={users
              .filter((user) => !user.email?.startsWith('unknown+') && user.email !== registration.email)
              .map((user) => ({ value: user.recordId!, label: user.displayName }))}
          />
        </Form.Item>
        <div className="actions">
          <Button htmlType="button" type="primary" danger onClick={onClose} disabled={isLinking}>
            {t('GLOBAL.CANCEL')}
          </Button>
          <Button htmlType="submit" type="primary" loading={isLinking} disabled={isLinking}>
            {t('GLOBAL.CONFIRM')}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

export default styled(ModalLinkToUser)`
  .description {
    font-size: 12px;
    color: ${colors.grey};
  }

  .form {
    margin-top: 15px;
    .actions {
      display: flex;
      align-items: center;
      gap: 10px;
      justify-content: flex-end;
      margin-top: 25px;
    }
  }
`;
