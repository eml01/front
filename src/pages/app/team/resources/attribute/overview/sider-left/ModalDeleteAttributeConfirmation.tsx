import { Button, Checkbox, Form, message, Modal } from 'antd';
import axios from 'axios';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';

interface Props {
  visible: boolean;
  onClose: () => void;
  onDeleteSuccess: () => void;
  id: string;
  attributeId: string;
  departmentId?: string;
}

const ModalDeleteAttributeConfirmation: React.FC<Props> = ({
  visible,
  onClose,
  onDeleteSuccess,
  id,
  attributeId,
  departmentId,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [isSaving, setIsSaving] = useState(false);
  const [form] = Form.useForm();
  const history = useHistory();

  const onFinish = async (values: any) => {
    setIsSaving(true);
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/resources/${id}/${attributeId}`, {
        data: {
          departmentId,
          deleteLinkedShifts: values.deleteLinkedShifts || false,
        },
      })
      .then(() => {
        message.success(t('ATTRIBUTES.MODAL_DELETE.MESSAGE_SUCCESS'));
        onDeleteSuccess();
        onClose();
        history.push(`/app/settings/attributes/manage/${id}`);
      })
      .catch(() => {
        message.error(t('ATTRIBUTES.MODAL_DELETE.MESSAGE_ERROR'));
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
        <p>{t('ATTRIBUTES.MODAL_DELETE.CONTENT')}</p>
        <Form.Item name="deleteLinkedShifts" valuePropName="checked" noStyle>
          <Checkbox>{t('ATTRIBUTES.MODAL_DELETE.DELETE_LINKED_SHIFTS')}</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ModalDeleteAttributeConfirmation;
