import { Menu } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';

interface Props {
  className?: string;
  setDuplicateWeekVisible: React.Dispatch<React.SetStateAction<boolean>>;
  onClick: () => void;
}

const DuplicatePreviousWeek: React.FC<Props> = ({ className, setDuplicateWeekVisible, onClick }) => {
  const { t } = useTranslation();
  const { hasLockedDay } = usePayrollLockedPeriod();

  const onDuplicate = () => {
    setDuplicateWeekVisible(true);
    onClick();
  };

  // La duplication recree toute la semaine affichee : elle n'a rien a y faire.
  return (
    <Menu.Item className={className} onClick={hasLockedDay ? undefined : onDuplicate} disabled={hasLockedDay}>
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-clone">{t('SCHEDULE.DUPLICATE_PREVIOUS_WEEK')}</PayrollLockedLabel>
      ) : (
        <>
          <i className="icon-clone" /> {t('SCHEDULE.DUPLICATE_PREVIOUS_WEEK')}
        </>
      )}
    </Menu.Item>
  );
};

export default styled(DuplicatePreviousWeek)`
  margin: 0 5px;
  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }
`;
