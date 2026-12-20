import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import { getContrast, minutesToHoursAndMinutes } from '@/utils';
import { SyncOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Modal, Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useExtraHoursTable } from '../hooks';
import { exportUserCounters, populateUserCounters } from './api';
import { ExtraHoursEvolutionChart } from './components';
import { useDeleteCounter, useUserCounters } from './hooks';
import ModalAdjustment from './ModalAdjustment';
import ModalWeekDetails from './ModalWeekDetails';
import { HeaderContainer, HeaderInfo, RECUP_BACKGROUND } from './styles';
import { CounterWeek, V4UserCounters } from './types';

moment.tz.setDefault('Atlantic/Reykjavik');

export interface IUserExtraHour {
  start: number;
  end: number;
  period: number;
  week: number;
  totalPlanned: number;
  totalClocking: number;
  balance: number;
  total: number;
  label: string;
  adjust: {
    id: string;
    adjusted: number;
    comment: string;
  } | null;
}

type ExtraHoursProps = {
  className?: string;
  user?: IUser;
  department?: IDepartment;
};

const ExtraHours: FC<ExtraHoursProps> = ({ className, user, department }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<{
    title: string;
    dataSource: any[];
    contractSource: string;
    contractHours?: number;
    plannedHours: number;
    clockedHours: number;
    displayClocking: boolean;
    recup: boolean;
    difference: number;
    absenceHours: number;
    workedHours: number;
    recupHours: number;
    contractDifferenceHours: number;
  } | null>(null);
  const [periodToAdjust, setPeriodToAdjust] = useState<number | null>(null);

  const { counters, loading, refetch } = useUserCounters(user?.recordId!);

  const onUpdateData = (data: V4UserCounters) => {
    queryClient.setQueryData(['get-user-counters', user?.recordId!], data);
  };

  const { deleteCounter } = useDeleteCounter((data: V4UserCounters) => onUpdateData(data));

  const onWantToDeleteAdjustment = (id: number) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('EXTRA_HOURS.MODAL_DELETE_ADJUSTMENT.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => deleteCounter({ userId: user?.recordId!, counterId: id }),
      onCancel: () => {},
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    populateUserCounters(user?.recordId!).then(() => {
      refetch().finally(() => setRefreshing(false));
    });
  };

  const onDownload = () => {
    if (!user?.recordId) return;
    setExporting(true);
    exportUserCounters(user.recordId)
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `counters-export-${user.recordId}-${moment().format('YYYY-MM-DD')}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
      })
      .finally(() => setExporting(false));
  };

  const onRowClick = (record: CounterWeek) => {
    if (record.days) {
      const { week, start, end, days } = record;
      setSelectedWeek({
        title:
          record.period === 'month'
            ? moment(start).format('MMMM YYYY')
            : `${t('SCHEDULE.WEEK_FIRST_LETTER')}${week} - ${t('GLOBAL.DATE_TO_DATE', {
                date1: moment(start).format('DD'),
                date2: moment(end).format('L'),
              })}`,
        dataSource: days,
        ...record,
      });
    }
  };

  const onRow = (extraHour: CounterWeek) => {
    return {
      onClick: () => {
        onRowClick(extraHour);
      },
      style: {
        backgroundColor: extraHour.recup ? RECUP_BACKGROUND : 'inherit',
      },
    };
  };

  const { columns } = useExtraHoursTable(onWantToDeleteAdjustment, (period) => setPeriodToAdjust(period), counters);

  return (
    <div className={className}>
      <Header>
        <div>
          <h4 style={{ marginBottom: 5 }}>{t('EXTRA_HOURS.EXTRA_HOURS_AND_RECOVERY')}</h4>
          {counters && (
            <BasisRow>
              <HeaderInfo>
                {counters.contractSources && counters.contractSources.length > 0 && (
                  <div>
                    {t('GLOBAL.BASIS_OF_CALCULATION')} :{' '}
                    {counters.contractSources.map((source, i) => {
                      let tag = null;
                      if (source.startsWith('planning_')) {
                        tag = (
                          <Tag
                            key={`planning-tag-${source}-${i}`}
                            name={t('GLOBAL.PLANNING')}
                            background={colors.blueLightPastel}
                            color={getContrast(colors.blueLightPastel)}
                            style={{ marginLeft: 6 }}
                          />
                        );
                      } else if (source.startsWith('clocking_')) {
                        tag = (
                          <Tag
                            key={`clocking-tag-${source}-${i}`}
                            name={t('GLOBAL.CLOCKING')}
                            background={colors.redDark}
                            color={getContrast(colors.redDark)}
                            style={{ marginLeft: 6 }}
                          />
                        );
                      } else if (source === 'plan_clock') {
                        tag = (
                          <Tag
                            key={`difference-tag-${source}-${i}`}
                            name={t('GLOBAL.DIFFERENCE')}
                            background={colors.greenLight}
                            color={getContrast(colors.greenLight)}
                            style={{ marginLeft: 6 }}
                          />
                        );
                      }
                      return (
                        <span key={source} style={{ marginRight: 12, display: 'inline-flex', alignItems: 'center' }}>
                          {t(`GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.${source}`)}
                          {tag}
                          {i !== counters.contractSources.length - 1 && ','}
                        </span>
                      );
                    })}
                  </div>
                )}
              </HeaderInfo>
              {counters.recuperationPlannedMinutesCurrentYear && counters.recuperationPlannedMinutesCurrentYear > 0 ? (
                <HeaderInfo style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  {t('EXTRA_HOURS.RECUP_PLANNED')}{' '}
                  <Tag
                    name={minutesToHoursAndMinutes(counters.recuperationPlannedMinutesCurrentYear)}
                    background="#000"
                    color="#fff"
                  />
                </HeaderInfo>
              ) : null}
            </BasisRow>
          )}
        </div>
        <HeaderContainer>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Button onClick={onDownload} loading={exporting}>
              {t('GLOBAL.DOWNLOAD')}
            </Button>
            <Button type="primary" danger onClick={onRefresh}>
              <SyncOutlined spin={refreshing} />
            </Button>
          </div>
        </HeaderContainer>
      </Header>
      <ExtraHoursEvolutionChart weeks={counters?.weeks || []} />
      <Table
        loading={loading || refreshing}
        dataSource={counters?.weeks || []}
        columns={columns}
        rowKey="period"
        onRow={onRow}
        pagination={false}
      />
      <ModalWeekDetails selectedWeek={selectedWeek} counters={counters} onClose={() => setSelectedWeek(null)} />
      <ModalAdjustment
        departmentId={department?.id}
        recordId={user?.recordId}
        period={periodToAdjust}
        onClose={() => setPeriodToAdjust(null)}
        onSave={(data: V4UserCounters) => {
          onUpdateData(data);
          setPeriodToAdjust(null);
        }}
      />
    </div>
  );
};

const Header = styled.header`
  h4 {
    margin: 0;
  }
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;

  @media screen and (max-width: 900px) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
`;

const BasisRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  gap: 16px;
`;

export default styled(ExtraHours)`
  .ant-table-row {
    background-color: white;
  }

  tbody tr {
    cursor: pointer;
  }

  .ant-table-cell .total {
    &.red,
    &.green {
      span {
        color: white;
        padding: 1px 3px;
        border-radius: 4px;
        font-weight: bold;
      }
    }
    &.red {
      span {
        background-color: ${colors.red};
      }
      i {
        color: ${colors.red};
      }
    }
    &.green {
      span {
        background-color: ${colors.green};
      }
      i {
        color: ${colors.green};
      }
    }
  }
`;
