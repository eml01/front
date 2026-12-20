import { IBalanceSheetData } from '@/types/user/balance-sheet-data.model';
import { IBalanceSheet } from '@/types/user/balance-sheet.model';
import { MONTHS } from '@/utils';
import { Modal, Table } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useBalanceSheetDetails } from '../../hooks';

interface Props {
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  balanceSheets: IBalanceSheetData | null;
  activeBalanceSheet: IBalanceSheet | null;
  norm?: 'strict' | 'smooth' | 'adden';
}

const ModalBalanceSheetDetails: React.FC<Props> = ({
  balanceSheets,
  activeBalanceSheet,
  visible,
  norm,
  setVisible,
}) => {
  const { t } = useTranslation();
  const { columns } = useBalanceSheetDetails(norm);
  const data = balanceSheets?.days[`${activeBalanceSheet?.year}${activeBalanceSheet?.month}`];

  const onClose = () => {
    setVisible(false);
  };

  return (
    <Modal
      title={t('USERS.BALANCE_SHEET.MODAL_DETAILS.TITLE', {
        sheet_title: activeBalanceSheet
          ? `${t(`GLOBAL.${MONTHS[activeBalanceSheet?.month - 1]}`)} ${activeBalanceSheet?.year}`
          : '--',
      })}
      visible={visible}
      onCancel={onClose}
      getContainer={false}
      forceRender
      footer={null}
      width={800}
    >
      <Table dataSource={data} columns={columns} pagination={false} />
    </Modal>
  );
};

export default ModalBalanceSheetDetails;
