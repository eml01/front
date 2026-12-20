import { IHrPartner } from '@/types/hr-partner.model';
import { Modal, Table } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSocSecDetailsTable } from '../hooks';

interface Props {
  className?: string;
  visible: boolean;
  defaultHrCodes: IHrPartner[];
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalDefaultHrCodes: React.FC<Props> = ({ className, visible, defaultHrCodes, setVisible }) => {
  const { t } = useTranslation();
  const { columns } = useSocSecDetailsTable();

  const onClose = () => {
    setVisible(false);
  };

  const onOk = () => {
    setVisible(false);
  };

  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      onOk={onOk}
      className={`${className} modal-info`}
      title={t('CUSTOM_HR_CODES.DEFAULT_CODES.TITLE')}
      style={{ height: '500px' }}
      bodyStyle={{ overflowY: 'auto', height: '500px' }}
    >
      {defaultHrCodes.map((partner) => (
        <Table dataSource={partner.codes} columns={columns} pagination={false} />
      ))}
    </Modal>
  );
};

export default ModalDefaultHrCodes;
