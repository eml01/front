import React, { useEffect, useState } from 'react';
import { Modal, Form, Button } from 'antd';

interface Props {
  departmentId?: string;
  visible: boolean;
  onClose: () => void;
  onCreateDemoData: () => Promise<void>;
}

const ModalCreateDemoData: React.FC<Props> = ({ visible, onClose, onCreateDemoData }) => {
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setIsSaving(false);
  }, [visible]);

  const onSave = () => {
    setIsSaving(true);
    onCreateDemoData()
      .then(() => {
        setIsSaving(false);
        onClose();
      })
      .catch((error) => {
        setIsSaving(false);
      });
  };

  return (
    <Modal
      visible={visible}
      onCancel={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      onOk={() => form.submit()}
      title="Création"
      getContainer={false}
      forceRender
      footer={[
        <Button disabled={isSaving} key="back" onClick={onClose}>
          Annuler
        </Button>,
        <Button key="submit" type="primary" loading={isSaving} onClick={onSave}>
          Créer
        </Button>,
      ]}
    >
      Êtes-vous sûr de vouloir créer des données démo ?
    </Modal>
  );
};

export default ModalCreateDemoData;
