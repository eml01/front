import React, { FC } from 'react';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { usePayrollLockedPeriod } from '../../hooks/usePayrollLock';
import PayrollLockedLabel from './PayrollLockedLabel';
import NewBadge from '@/pages/app/components/NewBadge';

type UnpublishAllShiftsProps = {
  className?: string;
  onClick: () => void;
  loading: boolean;
};

const UnpublishSelectedShifts: FC<UnpublishAllShiftsProps> = ({ className, onClick, loading }) => {
  const { t } = useTranslation();
  const { hasLockedDay } = usePayrollLockedPeriod();

  return (
    <Menu.Item
      className={`${className} ${loading && 'disabled'}`}
      onClick={hasLockedDay ? undefined : onClick}
      disabled={hasLockedDay}
    >
      {hasLockedDay ? (
        <PayrollLockedLabel icon="icon-arrows-cw">{t('schedule.more-menu.unpublish-selected')}</PayrollLockedLabel>
      ) : (
        <>
          <i className={loading ? 'icon-spin6' : 'icon-arrows-cw'} /> {t('schedule.more-menu.unpublish-selected')}{' '}
          <NewBadge end={'2025-10-01'} noTooltip />
        </>
      )}
    </Menu.Item>
  );
};

const UnpublishSelectedShiftsStyled = styled(UnpublishSelectedShifts)`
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
  }
`;

export default UnpublishSelectedShiftsStyled;
