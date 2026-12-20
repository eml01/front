import AppContext from '@/pages/app/context';
import { Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import { InitialStateType } from '../../redux/store';
import PayrollLockedLabel from './PayrollLockedLabel';

interface Props {
  className?: string;
  setImportWeekVisible: React.Dispatch<React.SetStateAction<boolean>>;
  onClick: () => void;
}

const ImportWeek: React.FC<Props> = ({ className, setImportWeekVisible, onClick }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const { selectedDate } = useSelector(({ selectedDate }: InitialStateType) => ({
    selectedDate,
  }));

  const { hasLockedDay } = usePayrollLockedPeriod();

  const onImport = () => {
    setImportWeekVisible(true);
    onClick();
  };

  // L'import ecrase toute la semaine : inutile de l'ouvrir pour se faire refuser.
  return (
    <Menu.Item className={className} onClick={hasLockedDay ? undefined : onImport} disabled={hasLockedDay}>
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-dupe">{t('SCHEDULE.IMPORT_WEEK.TITLE')}</PayrollLockedLabel>
      ) : (
        <>
          <i className="icon-dupe" /> {t('SCHEDULE.IMPORT_WEEK.TITLE')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(ImportWeek)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
