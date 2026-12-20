import AppContext from '@/pages/app/context';
import { IShift } from '@/types/shift.model';
import { Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';

interface Props {
  className?: string;
  selected_shifts_on_shift_key: IShift[] | null;
  onClick: () => void;
}

const DeleteMonth: React.FC<Props> = ({ className, selected_shifts_on_shift_key, onClick }) => {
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
      danger
      disabled={hasLockedDay || (selected_shifts_on_shift_key ? selected_shifts_on_shift_key.length <= 0 : true)}
    >
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-delete">
          {t('SCHEDULE.MONTHLY_VIEW.HEADER.DELETE_ALL_SELECTED_SHIFTS')}
        </PayrollLockedLabel>
      ) : (
        <>
          <i className="icon-delete" /> {t('SCHEDULE.MONTHLY_VIEW.HEADER.DELETE_ALL_SELECTED_SHIFTS')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(DeleteMonth)`
  margin: 0 5px;
  border-radius: 8px;
`;
