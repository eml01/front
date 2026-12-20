import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import { Conversation } from '@/types/conversations';
import { handleError } from '@/utils';
import { Form, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { FormSelect } from './form';

interface Props {
  className?: string;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  getConversations: () => Promise<void>;
  onConversationCreated?: (conversation: Conversation) => void;
}

const ModalCreateNewConversation: React.FC<Props> = ({
  className,
  visible,
  setVisible,
  getConversations,
  onConversationCreated,
}) => {
  const { t } = useTranslation();
  const { users, activeDepartment } = useAppState();
  const [form] = useForm();
  const [loading, setLoading] = useState<boolean>(false);

  const onCancel = () => {
    setVisible(false);
  };

  const onFinish = async (values: any) => {
    try {
      setLoading(true);
      const { response: conversation } = await apiV3<Conversation>('v3/conversations', {
        method: 'POST',
        body: JSON.stringify({ userRecordIds: values.userRecordIds }),
      });
      setVisible(false);
      getConversations();
      form.resetFields();
      // Call the callback with the newly created conversation
      onConversationCreated?.(conversation);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      className={className}
      forceRender={true}
      destroyOnClose={true}
      visible={visible}
      onCancel={onCancel}
      title={t('CONVERSATIONS.CREATE_CONVERSATION')}
      onOk={() => form.submit()}
      confirmLoading={loading}
    >
      <Form form={form} onFinish={onFinish} layout="vertical">
        <FormSelect
          name="userRecordIds"
          label={t('GLOBAL.USERS')}
          required
          selectProps={{ mode: 'multiple', size: 'large' }}
        >
          {users
            .filter((user) => user.recordId !== activeDepartment?.userRecordId)
            .map((user) => (
              <Select.Option key={user.recordId}>{user.displayName}</Select.Option>
            ))}
        </FormSelect>
      </Form>
    </Modal>
  );
};

export default styled(ModalCreateNewConversation)``;
