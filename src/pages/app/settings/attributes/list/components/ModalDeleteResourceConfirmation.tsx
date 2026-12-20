import { Button, Checkbox, Form, message, Modal } from 'antd';
import axios from 'axios';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  visible: boolean;
  onClose: () => void;
  resourceId: string;
  departmentId?: string;
  onDeleteSuccess: (resourceId: string) => void;
  onDeleteError: (resourceId: string) => void;
}

const ModalDeleteResourceConfirmation: React.FC<Props> = ({
  visible,
  onClose,
  resourceId,
  departmentId,
  onDeleteSuccess,
  onDeleteError,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [isSaving, setIsSaving] = useState(false);
  const [form] = Form.useForm();

  const onFinish = async (values: any) => {
    setIsSaving(true);
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/resources/${resourceId}`, {
        params: {
          departmentId,
        },
        data: {
          deleteLinkedShifts: values.deleteLinkedShifts || false,
        },
      })
      .then(() => {
        onClose();
        onDeleteSuccess(resourceId);
      })
      .catch(() => {
        message.error(t('RESOURCES.MODAL_DELETE_RESOURCE.MESSAGE_ERROR'));
        onDeleteError(resourceId);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Modal
      forceRender={true}
      maskClosable={false}
      destroyOnClose={true}
      visible={visible}
      onCancel={onClose}
      className={'modal-danger'}
      title={t('GLOBAL.DELETION')}
      footer={[
        <Button key="back" onClick={onClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isSaving} onClick={() => form.submit()}>
          {t('GLOBAL.REMOVE')}
        </Button>,
      ]}
    >
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <p>{t('RESOURCES.MODAL_DELETE_RESOURCE.CONTENT')}</p>
        <Form.Item name="deleteLinkedShifts" valuePropName="checked" noStyle>
          <Checkbox>{t('RESOURCES.MODAL_DELETE_RESOURCE.DELETE_LINKED_SHIFTS')}</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ModalDeleteResourceConfirmation;
