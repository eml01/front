import { Modal } from 'antd';
import React from 'react';

interface Props {
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalAccountCreated: React.FC<Props> = ({ visible, setVisible }) => {
  return (
    <Modal
      visible={visible}
      title="Compte créé !"
      onCancel={() => {
        setVisible(false);
      }}
      onOk={() => {
        setVisible(false);
      }}
    >
      Félicitations, le compte a été créé avec succès !
    </Modal>
  );
};

export default ModalAccountCreated;
