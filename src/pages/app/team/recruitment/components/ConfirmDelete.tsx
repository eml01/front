import React from 'react';
import { useTranslation } from 'react-i18next';
import ConfirmAction from './ConfirmAction';

type Props = {
  children: React.ReactElement;
  okText?: string;
  onConfirm?: () => void;
};

const ConfirmDelete: React.FC<Props> = ({ children, okText, onConfirm }) => {
  const { t } = useTranslation('recruitment');
  return (
    <ConfirmAction danger title={t('DRAWER.DELETE_CONFIRM')} okText={okText ?? t('COMMON.DELETE')} onConfirm={onConfirm}>
      {children}
    </ConfirmAction>
  );
};

export default ConfirmDelete;
