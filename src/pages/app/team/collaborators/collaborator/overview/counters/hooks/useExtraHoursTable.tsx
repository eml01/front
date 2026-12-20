import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, minutesToHoursAndMinutes } from '@/utils';
import { Button, Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IUserExtraHour } from '../extra-hours';
import { FlexCell, RecupIconContainer } from '../extra-hours/styles';
import { CounterWeek, V4UserCounters } from '../extra-hours/types';

export const useExtraHoursTable = (
  onWantToDeleteAdjustment: (id: number) => void,
  onChangePeriodToAdjust: (period: number | null) => void,
  counters: V4UserCounters | null,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { features, featuresContext } = useAppState();

  const planning = counters?.planning ?? false;
  const clocking = counters?.clocking ?? false;
  const displayContract = counters?.displayContract !== false;
  const hasClocking =
    counters?.contractSources?.includes('clocking_default') ||
    counters?.contractSources?.includes('clocking_schedule_contractual') ||
    counters?.contractSources?.includes('clocking_contract_hr') ||
    counters?.contractSources?.includes('clocking_profile_hr') ||
    counters?.contractSources?.includes('plan_clock');

  const isDifference = counters?.contractSources?.includes('plan_clock');

  useEffect(() => {
    if (!counters) return;

    setColumns([
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        width: 200,
        render: (_text: string, extraHour: IUserExtraHour) => {
          const { week, start, end } = extraHour;
          if ((extraHour as CounterWeek).period === 'month') {
            return <span style={{ textTransform: 'capitalize' }}>{moment(start).format('MMMM YYYY')}</span>;
          }
          return (
            <span>
              {t('SCHEDULE.WEEK_FIRST_LETTER')}
              {week} -{' '}
              {t('GLOBAL.DATE_TO_DATE', {
                date1: moment(start).format('DD'),
                date2: moment(end).format('L'),
              })}
            </span>
          );
        },
      },
      ...(planning
        ? [
            {
              title: t('GLOBAL.PLANNED'),
              dataIndex: 'planned',
              align: 'center',
              width: 120,
              render: (_text: string, record: CounterWeek) => {
                return (
                  <FlexCell style={{ justifyContent: 'center' }}>
                    <span>{minutesToHoursAndMinutes(record.plannedHours)}</span>
                    {record.recup && (
                      <RecupIconContainer>
                        <Icon icon="clock-rotate-left" />
                      </RecupIconContainer>
                    )}
                  </FlexCell>
                );
              },
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.CLOCKING) && hasClocking
        ? [
            {
              title: t('GLOBAL.CLOCKING'),
              dataIndex: 'clocking',
              align: 'center',
              width: 120,
              render: (_text: string, record: CounterWeek) => {
                return (
                  <FlexCell style={{ justifyContent: 'center' }}>
                    <span>{minutesToHoursAndMinutes(record.clockedHours)}</span>
                    {(record as any).warning && (
                      <Tooltip title={t('EXTRA_HOURS.WARNING_TOOLTIP')}>
                        <Icon
                          icon="triangle-exclamation"
                          style={{
                            color: colors.red,
                            marginLeft: 8,
                          }}
                        />
                      </Tooltip>
                    )}
                  </FlexCell>
                );
              },
            },
          ]
        : []),
      ...(displayContract && !isDifference
        ? [
            {
              title: t('GLOBAL.CONTRACT'),
              dataIndex: 'contract',
              align: 'center',
              render: (_text: string, record: CounterWeek) => {
                return minutesToHoursAndMinutes(record.contractHours);
              },
            },
          ]
        : []),
      {
        title: t('GLOBAL.BALANCE'),
        dataIndex: 'balance',
        align: 'center',
        render: (text: string, record: CounterWeek) => {
          const hours = hasClocking ? record.balanceClockedHours : record.balancePlannedHours;
          return minutesToHoursAndMinutes(hours, true);
        },
      },
      {
        title: t('GLOBAL.TOTAL'),
        dataIndex: 'total',
        align: 'center',
        render: (text: string, record: CounterWeek) => {
          const { total, adjust, year, week } = record;

          if (adjust) {
            const { id, notes, value } = adjust;
            return (
              <div className={`total ${value < 0 ? 'red' : 'green'}`}>
                <Tooltip title={notes}>
                  <span>{minutesToHoursAndMinutes(Math.round(Number(value)), true)}</span>
                </Tooltip>
                <Button
                  shape="circle"
                  type="text"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onWantToDeleteAdjustment(id);
                  }}
                >
                  <i className="icon-trash-empty" />
                </Button>
              </div>
            );
          } else {
            return (
              <div
                className="total"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onChangePeriodToAdjust(parseInt(`${year}${week < 10 ? `0${week}` : week}`));
                }}
                style={{ cursor: 'pointer', display: 'inline-block' }}
              >
                <span>{minutesToHoursAndMinutes(total, true)}</span>
                <span>
                  <i className="icon-edit" style={{ color: colors.green }} />
                </span>
              </div>
            );
          }
        },
      },
    ]);
  }, [features, planning, clocking, hasClocking]);

  return { columns };
};
