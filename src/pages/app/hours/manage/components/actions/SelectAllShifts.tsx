import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import AppContext from '@/pages/app/context';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';
import { Menu } from 'antd';

interface Props {
  className?: string;
  allShiftsSelected: boolean;
  onClick: () => void;
}

const SelectAllShifts: React.FC<Props> = ({ className, allShiftsSelected, onClick }) => {
  const { t } = useTranslation();
  const { hasLockedDay } = usePayrollLockedPeriod();
  const {
    state: { activeDepartmentId, activeSection },
    dispatch,
  } = useContext(AppContext);

  return (
    <Menu.Item className={className} onClick={hasLockedDay ? undefined : onClick} disabled={hasLockedDay}>
      {hasLockedDay ? (
        <PayrollLockedLabel icon={allShiftsSelected ? 'icon-check' : 'icon-check-empty'}>
          {allShiftsSelected
            ? t('SCHEDULE.MONTHLY_VIEW.HEADER.DESELECT_ALL_SHIFTS')
            : t('SCHEDULE.MONTHLY_VIEW.HEADER.SELECT_ALL_SHIFTS')}
        </PayrollLockedLabel>
      ) : (
        <>
          <i className={allShiftsSelected ? 'icon-check' : 'icon-check-empty'} />{' '}
          {allShiftsSelected
            ? t('SCHEDULE.MONTHLY_VIEW.HEADER.DESELECT_ALL_SHIFTS')
            : t('SCHEDULE.MONTHLY_VIEW.HEADER.SELECT_ALL_SHIFTS')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(SelectAllShifts)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
