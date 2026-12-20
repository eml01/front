import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import debounce from 'lodash/debounce';
import Icon from '@/components/icon/Icon';
import { Button, Input, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import type { DpaeStatus, DpaeUrgency } from '../type';

type HeaderProps = {
  className?: string;
  onFilterChange: (filters: { status?: DpaeStatus; urgency?: DpaeUrgency }) => void;
  onSearchChange: (q: string) => void;
  currentSearch?: string;
  currentStatus?: DpaeStatus;
  currentUrgency?: DpaeUrgency;
  onCreateDpae: () => void;
}

const Header: React.FC<HeaderProps> = ({
  className,
  onFilterChange,
  onSearchChange,
  currentSearch = '',
  currentStatus,
  currentUrgency,
  onCreateDpae,
}) => {
  const { t } = useTranslation();

  const [localSearch, setLocalSearch] = useState(currentSearch);

  useEffect(() => {
    setLocalSearch(currentSearch);
  }, [currentSearch]);

  const debouncedSearch = useMemo(() => debounce(onSearchChange, 500), [onSearchChange]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  const onSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setLocalSearch(q);
    debouncedSearch(q);
  };

  const onStatusFilter = (value: DpaeStatus | undefined) => {
    onFilterChange({ status: value });
  };

  const onUrgencyFilter = (value: DpaeUrgency | undefined) => {
    onFilterChange({ urgency: value });
  };

  const statusOptions = [
    { value: 'draft', label: t('dpae.statuses.draft') },
    { value: 'validated', label: t('dpae.statuses.validated') },
    { value: 'pending', label: t('dpae.statuses.pending') },
    { value: 'submitted', label: t('dpae.statuses.submitted') },
    { value: 'accepted', label: t('dpae.statuses.accepted') },
    { value: 'rejected', label: t('dpae.statuses.rejected') },
    { value: 'error', label: t('dpae.statuses.error') },
  ];

  const urgencyOptions = [
    { value: 'high', label: t('dpae.urgency.high') },
    { value: 'medium', label: t('dpae.urgency.medium') },
    { value: 'normal', label: t('dpae.urgency.normal') },
    { value: 'overdue', label: t('dpae.urgency.overdue') },
  ];

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>{t('dpae.title')}</h2>
        </div>
        <div className="right">
          <Button type="primary" onClick={onCreateDpae}>
            {t('dpae.create')}
          </Button>
        </div>
      </div>
      <div className="bottom">
        <Select
          placeholder={t('dpae.filters.status')}
          allowClear
          style={{ width: 150 }}
          value={currentStatus || undefined}
          onChange={onStatusFilter}
          options={statusOptions}
        />
        <Select
          placeholder={t('dpae.filters.urgency')}
          allowClear
          style={{ width: 150 }}
          value={currentUrgency || undefined}
          onChange={onUrgencyFilter}
          options={urgencyOptions}
        />
        <Input
          allowClear
          placeholder={t('GLOBAL.SEARCH')}
          suffix={<Icon icon={['fas', 'magnifying-glass']} />}
          onChange={onSearch}
          value={localSearch}
          style={{ width: 200 }}
        />
      </div>
    </header>
  );
};

export default styled(Header)`
  display: flex;
  flex-direction: column;
  gap: 16px;

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .bottom {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .left {
    display: flex;
    align-items: center;

    h2 {
      margin: 0;
    }
  }

  .right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;
