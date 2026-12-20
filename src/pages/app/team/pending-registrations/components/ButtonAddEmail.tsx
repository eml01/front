import React from 'react';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';

type Props = {
  className?: string;
  onClick: () => void;
};

const ButtonAddEmail: React.FC<Props> = ({ className, onClick }) => {
  const { t } = useTranslation();

  return (
    <Button className={className} onClick={onClick}>
      <Icon icon={['fas', 'triangle-exclamation']} />
      <span>{t('pending-registrations.actions.add-email')}</span>
    </Button>
  );
};

export default styled(ButtonAddEmail)`
  &.ant-btn {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    border: none;
    border-radius: 11px;
    background-color: #fff7e6;
    color: #d46b08;
    font-size: 12px;
    font-weight: 600;

    &:hover,
    &:focus {
      background-color: ${colors.orangeLight};
      color: #d46b08;
    }

    svg {
      margin-right: 5px;
      color: ${colors.orange};
      font-size: 11px;
    }
  }
`;
