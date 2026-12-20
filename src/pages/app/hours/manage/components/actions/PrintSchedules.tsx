import React from 'react';
import styled from 'styled-components';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  onClick: () => void;
}

const PrintSchedules: React.FC<Props> = ({ className, onClick }) => {
  const { t } = useTranslation();

  return (
    <Menu.Item className={className} onClick={onClick}>
      <i className="icon-print" /> {t('SCHEDULE.PRINT_SCHEDULE')}
    </Menu.Item>
  );
};

export default styled(PrintSchedules)`
  margin: 0 5px;

  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
