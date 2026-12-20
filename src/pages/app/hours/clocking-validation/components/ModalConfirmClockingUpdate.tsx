import React, { FC } from 'react';
import TextArea from 'antd/lib/input/TextArea';
import { useTranslation } from 'react-i18next';
import { Button, Form, FormInstance, Modal } from 'antd';

type ModalConfirmClockingUpdateProps = {
  visible: boolean;
  isSaving: boolean;
  form: FormInstance;
  onClose: () => void;
  onFinish: (values: any) => void;
};

const ModalConfirmClockingUpdate: FC<ModalConfirmClockingUpdateProps> = ({
  visible,
  isSaving,
  form,
  onClose,
  onFinish,
}) => {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      title={t('CLOCKINGS.MODAL_SAVE_CLOCKING.TITLE')}
      getContainer={false}
      forceRender
      footer={[
        <Button key="back" onClick={onClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" htmlType="submit" loading={isSaving} onClick={() => form.submit()}>
          {t('GLOBAL.SAVE')}
        </Button>,
      ]}
    >
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <Form.Item label={t('GLOBAL.COMMENT')} name={'comment'} rules={[{ required: true }]}>
          <TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ModalConfirmClockingUpdate;
