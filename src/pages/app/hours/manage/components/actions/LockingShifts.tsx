import React, { FC } from 'react';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';
import NewBadge from '@/pages/app/components/NewBadge';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';

type LockingShiftsProps = {
  className?: string;
  onClick: () => void;
  lock: boolean;
  count: number;
  loading: boolean;
};

const LockingShifts: FC<LockingShiftsProps> = ({ className, onClick, lock, count, loading }) => {
  const { t } = useTranslation();
  const { hasLockedDay } = usePayrollLockedPeriod();

  return (
    <Menu.Item
      className={`${className} ${loading && 'disabled'}`}
      onClick={hasLockedDay ? undefined : onClick}
      disabled={hasLockedDay}
    >
      {hasLockedDay ? (
        <PayrollLockedLabel icon={lock ? 'icon-lock' : 'icon-lock-open'}>
          {t(lock ? `schedule.more-menu.lock-selected` : `schedule.more-menu.unlock-selected`, {
            count,
          })}
        </PayrollLockedLabel>
      ) : (
        <>
          <i className={loading ? 'icon-spin6' : lock ? 'icon-lock' : 'icon-lock-open'} />
          {t(lock ? `schedule.more-menu.lock-selected` : `schedule.more-menu.unlock-selected`, {
            count,
          })}
          <NewBadge end={'2025-10-01'} noTooltip />
        </>
      )}
    </Menu.Item>
  );
};

const LockingShiftsStyled = styled(LockingShifts)`
  margin: 0 5px;

  .ant-dropdown-menu-title-content {
    display: flex;
    gap: 7px;
  }

  &.disabled {
    opacity: 0.5;
    pointer-events: none;

    i {
      height: 20px;
      width: 20px;
      animation: rotation 2s infinite linear;
    }
  }

  &:hover {
    background-color: #efefef !important;
    border-radius: 8px;
  }

  @keyframes rotation {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(359deg);
    }
`;

export default LockingShiftsStyled;
