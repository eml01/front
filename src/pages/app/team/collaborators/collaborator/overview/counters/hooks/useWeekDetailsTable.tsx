import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, isNullOrUndefined, minutesToHoursAndMinutes } from '@/utils';
import { Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AbsenceText, CenteredCell, FlexCell, HIGHLIGHT_GREEN } from '../extra-hours/styles';
import { CounterDay, V4UserCounters } from '../extra-hours/types';

export const useWeekDetailsTable = (counters: V4UserCounters | null, selectedWeek: any) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { features, featuresContext } = useAppState();

  const scheduleContractual =
    counters?.contractSources?.includes('planning_schedule_contractual') ||
    counters?.contractSources?.includes('clocking_schedule_contractual');
  const hasClocking =
    selectedWeek?.contractSource?.startsWith('clocking_') || selectedWeek?.contractSource === 'plan_clock';
  const isDifference = selectedWeek?.contractSource === 'plan_clock';

  const getPlannedCellStyle = (record: CounterDay) => {
    if (!hasClocking && !isNullOrUndefined(record.plannedHours) && !record.recup) {
      return { style: { backgroundColor: HIGHLIGHT_GREEN } };
    }
    return {};
  };

  const getClockingCellStyle = (record: CounterDay) => {
    if (hasClocking && !isNullOrUndefined(record.clockedHours) && !record.recup) {
      return { style: { backgroundColor: HIGHLIGHT_GREEN } };
    }
    return {};
  };

  useEffect(() => {
    if (!counters) return;

    // Création des colonnes de base
    let baseColumns: any[] = [
      {
        title: t('GLOBAL.DATE'),
        dataIndex: 'date',
        width: 200,
        render: (_text: string, record: CounterDay) => {
          return moment(record.date).format('L');
        },
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'description',
        render: (_text: string, record: CounterDay) => {
          const description =
            record.counterType === 'WORK' ? t('users.profile.counters.extra-hours.day-worked') : record.description;

          return (
            <FlexCell>
              {description}
              {record.recup && <Icon icon="clock-rotate-left" style={{ marginLeft: 8 }} />}
            </FlexCell>
          );
        },
      }
    ];

    // Si scheduleContractual, injecte la colonne contrat AVANT Planning
    if (scheduleContractual) {
      baseColumns.push({
        title: t('GLOBAL.CONTRACT'),
        dataIndex: 'contractWorktime',
        align: 'center',
        render: (_text: string, record: CounterDay) => {
          if (isNullOrUndefined(record.contractHours)) return null;
          return (
            <CenteredCell>
              <span>
                {record.recup ? '(-) ' : ''}
                {minutesToHoursAndMinutes(record.contractHours)}
              </span>
            </CenteredCell>
          );
        },
      });
    }

    // Ajoute la colonne prévue (Planning) si nécessaire
      baseColumns.push({
        title: t('GLOBAL.PLANNED'),
        dataIndex: 'plannedWorktime',
        align: 'center',
        onCell: (record: CounterDay) => getPlannedCellStyle(record),
        render: (_text: string, record: CounterDay) => {
          const { plannedHours } = record;
          return isNullOrUndefined(plannedHours) ? null : (
            <CenteredCell>
              <span>
                {record.recup ? '(-) ' : ''}
                {minutesToHoursAndMinutes(plannedHours)}
              </span>
            </CenteredCell>
          );
        },
      });

    // Ajoute la colonne pointage (Clocking) si activée
    if ((hasFeature(features, FeatureSlug.CLOCKING)) && hasClocking) {
      baseColumns.push({
        title: t('GLOBAL.CLOCKING'),
        dataIndex: 'clockinWorktime',
        align: 'center',
        onCell: (record: CounterDay) => getClockingCellStyle(record),
        render: (_text: string, record: CounterDay) => {
          const hours = record.isAbsence ? record.plannedHours : record.clockedHours;
          const recup = record.recup;
          if (isNullOrUndefined(hours)) return null;
          return (
            <CenteredCell>
              {record.isAbsence ? (
                <AbsenceText>{`${recup ? '(-) ' : '('}${minutesToHoursAndMinutes(hours)}${!recup ? ')' : ''}`}</AbsenceText>
              ) : (
                <span>{minutesToHoursAndMinutes(hours)}</span>
              )}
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
            </CenteredCell>
          );
        },
      });
    }

    if (isDifference || scheduleContractual) {
      baseColumns.push({
        title: t('GLOBAL.BALANCE'),
        dataIndex: 'balance',
        align: 'center',
        render: (_text: string, record: CounterDay) => {
          return minutesToHoursAndMinutes(record.difference, true);
        },
      });
    }

    setColumns(baseColumns);
  }, [
    features,
    counters?.planning,
    counters?.clocking,
    counters?.displayContract,
    scheduleContractual,
    selectedWeek,
    hasClocking,
  ]);

  return { columns };
};
