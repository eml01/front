import React, { useState, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import AppContext from '@/pages/app/context';
import styled from 'styled-components';
import { Menu } from 'antd';

interface Props {
  className?: string;
  onClick: () => void;
}

const CopyDay: React.FC<Props> = ({ className, onClick }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  return (
    <Menu.Item className={className} onClick={onClick}>
      <i className="icon-copy" /> {t('SCHEDULE.COPY_FULL_DAY')}
    </Menu.Item>
  );
};

export default styled(CopyDay)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
