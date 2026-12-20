import React, { useState, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import AppContext from '@/pages/app/context';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';
import { Menu } from 'antd';
import { IShift } from '@/types/shift.model';

interface Props {
  className?: string;
  clipboard: {
    shifts: IShift[];
    startDate: moment.Moment;
  } | null;
  onClick: () => void;
}

const PasteShifts: React.FC<Props> = ({ className, clipboard, onClick }) => {
  const { t } = useTranslation();
  const { hasLockedDay } = usePayrollLockedPeriod();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  return (
    <Menu.Item
      className={className}
      onClick={hasLockedDay ? undefined : onClick}
      disabled={hasLockedDay || !clipboard?.shifts.length}
    >
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-paste">{t('SCHEDULE.PASTE_SHIFT(S)')}</PayrollLockedLabel>
      ) : (
        <>
          <i className="icon-paste" /> {t('SCHEDULE.PASTE_SHIFT(S)')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(PasteShifts)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
