import AppContext from '@/pages/app/context';
import { Menu } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';

interface Props {
  className?: string;
  shiftIds: string[];
  onClick: () => void;
}

const DeleteDay: React.FC<Props> = ({ className, shiftIds, onClick }) => {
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
      disabled={hasLockedDay || !shiftIds.length}
    >
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-delete">{t('SCHEDULE.REMOVE_SHIFT(S)')}</PayrollLockedLabel>
      ) : (
        <>
          <i className="icon-delete" /> {t('SCHEDULE.REMOVE_SHIFT(S)')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(DeleteDay)`
  margin: 0 5px;
  border-radius: 8px;
`;
