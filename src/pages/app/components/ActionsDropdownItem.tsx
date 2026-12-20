import AppContext from '@/pages/app/context';
import { Menu, Modal, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  onClick: () => void;
  icon?: string;
  text: string;
  disabled?: boolean;
  danger?: boolean;
  modalConfirmTitle?: string;
  modalConfirmContent?: string;
  modalConfirmOkText?: string;
  tooltip?: string;
  hidden?: boolean;
}

const ActionsDropdownItem: React.FC<Props> = ({
  className,
  onClick,
  text,
  icon,
  disabled,
  danger,
  modalConfirmTitle,
  modalConfirmContent,
  modalConfirmOkText,
  tooltip,
  hidden,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  if (hidden) return null;

  const onShowModalConfirm = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: modalConfirmTitle ? modalConfirmTitle : 'Attention',
      icon: null,
      content: modalConfirmContent,
      maskClosable: true,
      okText: modalConfirmOkText ? modalConfirmOkText : 'Ok',
      onOk: () => {
        onClick();
      },
    });
  };

  return (
    <Menu.Item
      className={`${className} ${danger ? '' : 'with-hover'}`}
      onClick={modalConfirmContent ? onShowModalConfirm : onClick}
      disabled={disabled}
      danger={danger}
    >
      {tooltip ? (
        <Tooltip overlay={tooltip} placement="left">
          <div>
            <i className={`icon-${icon}`} style={{ fontSize: 16 }} /> {text}
          </div>
        </Tooltip>
      ) : (
        <>
          <i className={`icon-${icon}`} style={{ fontSize: 16 }} /> {text}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(ActionsDropdownItem)`
  margin: 0 5px;
  border-radius: 8px;

  &.with-hover:hover {
    background-color: #dddddd;
  }
`;
