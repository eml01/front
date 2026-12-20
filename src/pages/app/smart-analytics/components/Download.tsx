import React, { FC, useState } from 'react';
import { saveAs } from 'file-saver';
import { message } from 'antd';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Button } from 'antd';
import { DateLevel, Tab } from '../types';

const SLUG_MAP: Record<Tab, string> = {
  'planned-vs-clocking': 'planningVsClocking',
  'sales-forecast-vs-actual-sales': 'turnover',
  'employee-costs': 'employeeCosts',
  'labour-cost-mix': 'labourCostMix',
  productivity: 'productivity',
  'planning-adherence': 'planningAdherence',
  'planning-operations': 'shiftActivity',
  'clocking-operations': 'clockingOperations',
  'clocking-statistics': 'clockingStatistics',
  'mobile-app-activity': 'mobileApp',
  hr: 'hr',
};

const GROUP_BY_MAP: Record<DateLevel, string> = {
  date: 'daily',
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
};

type DownloadProps = {
  className?: string;
  tab: Tab;
  filename: string;
  startDate: string;
  endDate: string;
  dateLevel: DateLevel;
  accountIds: string[];
  departmentIds?: string[];
  sectionIds?: string[];
  disabled?: boolean;
};

const Download: FC<DownloadProps> = ({
  className,
  tab,
  filename,
  startDate,
  endDate,
  dateLevel,
  accountIds,
  departmentIds,
  sectionIds,
  disabled,
}) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading || !accountIds.length) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        from: startDate,
        to: endDate,
        groupBy: GROUP_BY_MAP[dateLevel],
      });
      accountIds.forEach((id) => params.append('accounts[]', id));
      departmentIds?.forEach((id) => params.append('departments[]', id));
      sectionIds?.forEach((id) => params.append('sections[]', id));

      const slug = SLUG_MAP[tab];
      const url = `${process.env.REACT_APP_API_URL_V4}/analytics/smart/${slug}/export?${params.toString()}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken') ?? ''}`,
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      saveAs(blob, `${filename}.xlsx`);
    } catch (error) {
      message.error('Export failed');
      // eslint-disable-next-line no-console
      console.error('smart-analytics export', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button className={className} onClick={handleClick} loading={loading} disabled={disabled}>
      Export
      <Icon icon={['fas', 'arrow-right-to-bracket']} rotation={90} />
    </Button>
  );
};

export const DownloadStyled = styled(Download)`
  font-weight: 500;
  margin-left: auto;
  border-radius: 8px;
  padding-left: 15px;
  padding-right: 15px;
  border: 1px solid ${colors.greyLight};

  svg {
    margin-left: 7px;
  }
`;
