import React, { useState, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import AppContext from '@/pages/app/context';
import styled from 'styled-components';
import { Menu } from 'antd';

interface Props {
  className?: string;
  setShowModalCreateShiftTemplate: React.Dispatch<React.SetStateAction<boolean>>;
  onClick: () => void;
}

const SaveWeek: React.FC<Props> = ({ className, setShowModalCreateShiftTemplate, onClick }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const onCreateTemplate = () => {
    setShowModalCreateShiftTemplate(true);
    onClick();
  };

  return (
    <Menu.Item className={className} onClick={onCreateTemplate}>
      <i className="icon-save" /> {t('SCHEDULE.SAVE_THE_WEEK')}
    </Menu.Item>
  );
};

export default styled(SaveWeek)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
