import { Modal } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  children: React.ReactElement;
  title: string;
  content?: React.ReactNode;
  okText?: string;
  danger?: boolean;
  onConfirm?: () => void;
};

const ConfirmAction: React.FC<Props> = ({ children, title, content, okText, danger, onConfirm }) => {
  const { t } = useTranslation('recruitment');

  const confirm = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    Modal.confirm({
      title,
      content,
      okText: okText || t('COMMON.CONFIRM'),
      cancelText: t('COMMON.CANCEL'),
      okButtonProps: danger ? { danger: true } : undefined,
      onOk: onConfirm,
    });
  };

  return React.cloneElement(children, {
    onClick: (e: React.MouseEvent) => {
      children.props.onClick?.(e);
      confirm(e);
    },
  });
};

export default ConfirmAction;
