import AiTag from '@/components/ai-tag';
import AppContext from '@/pages/app/context';
import { useWidget } from '@/pages/app/dashboard/hooks';
import colors from '@/styles/colors';
import { IShift } from '@/types/shift.model';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { Segmented, Spin } from 'antd';
import { isNaN } from 'lodash';
import moment from 'moment';
import React, { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import { InitialStateType } from '../../redux/store';

interface Props {
  className?: string;
  turnover: any;
  loadingStats: boolean;
}

/**
 * Le ratio de masse salariale se lit sur deux bases distinctes :
 *  - "prévisionnel" : ce que le planning coûte tel qu'il a été construit (shift.price) ;
 *  - "réel" : ce que la journée a réellement coûté, pointages clôturés à l'appui.
 * Les deux séries sont accumulées en parallèle pour chaque jour, ce qui permet
 * d'afficher l'une et de garder l'autre en contrefactuelle sous la valeur.
 */
type DayFigures = {
  plannedCost: number;
  plannedMinutes: number;
  realCost: number;
  realMinutes: number;
  /** Shifts pointables et pointés, absences exclues : dénominateur du marqueur "partiel". */
  clockedShifts: number;
  clockableShifts: number;
  /** Tout ce qui pèse dans la journée, absences payées comprises. */
  countedShifts: number;
};

type RatioBasis = 'real' | 'planned' | 'gap';

type StatCell = {
  value: string | null;
  sub?: string | null;
  color?: string;
  ai?: boolean;
};

type StatRow = {
  id: string;
  title: string;
  height: number;
  cells: StatCell[];
  control?: React.ReactNode;
};

const ROW_HEIGHT_SIMPLE = 16;
const ROW_HEIGHT_WITH_SUB = 30;
const ROW_HEIGHT_RATIO = 44;

const emptyFigures = (): DayFigures => ({
  plannedCost: 0,
  plannedMinutes: 0,
  realCost: 0,
  realMinutes: 0,
  clockedShifts: 0,
  clockableShifts: 0,
  countedShifts: 0,
});

/**
 * V3 sérialise `end` avec strtotime(null), qui vaut `false` tant que le collaborateur
 * n'a pas dépointé. Tester `!== null && !== undefined` laissait donc passer les pointages
 * en cours, dont le worktime vaut 0 : le shift tombait à 0€ tout en gardant ses heures.
 */
const isClockingClosed = (clocking: { end?: number }) => !!clocking.end;

/** Minutes payées du shift. `effectiveWorktime` (en secondes) ne déduit que les pauses non payées. */
const plannedMinutesOf = (shift: IShift) =>
  shift.effectiveWorktime !== undefined && shift.effectiveWorktime !== null ? shift.effectiveWorktime / 60 : 0;

const ScheduleStats: React.FC<Props> = ({ className, turnover, loadingStats }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeSection },
  } = useContext(AppContext);
  const { days, shiftsByUsers, startDate, showAbsences, isLoading, endDate, filteredShiftsByUsers } = useSelector(
    ({
      days,
      shiftsByUsers,
      startDate,
      showAbsences,
      isLoading,
      endDate,
      filteredShiftsByUsers,
    }: InitialStateType) => ({
      days,
      shiftsByUsers,
      startDate,
      endDate,
      isLoading,
      showAbsences,
      filteredShiftsByUsers,
    }),
  );
  const [ratioBasis, setRatioBasis] = useState<RatioBasis>('planned');
  const { widget: realProductivity, loading: realProductivityLoading } = useWidget(
    'productivity',
    startDate.format('Y-MM-DD'),
    endDate.format('Y-MM-DD'),
    activeSection,
  );

  /** Date du jour en heure locale : moment est épinglé sur UTC (moment.tz.setDefault dans index.tsx). */
  const todayString = useMemo(() => {
    const now = new Date();
    const pad = (value: number) => `${value}`.padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }, []);

  const figuresPerDay = useMemo(() => {
    const perDay: { [key: string]: DayFigures } = {};
    days.forEach(({ date_string }) => {
      perDay[date_string] = emptyFigures();
    });

    filteredShiftsByUsers.forEach((shiftsByUser) => {
      // Early return if type of shift is 'open shifts' or no section is selected
      if (shiftsByUser.user.recordId === null) {
        return;
      }

      shiftsByUser.shifts
        .filter((shift) => shift.hide != true)
        .filter((shift) => (activeSection && shift.section ? shift.section?.id == activeSection : true))
        .forEach((shift) => {
          if (!shift || !shift.startDate) return;
          if (shift.shyftType === 3) return;
          if (shift.dayoff && !shift.dayoff.paid) return;

          const date = moment(shift.startDate).format('YYYY-MM-DD');
          if (!perDay[date]) return;

          const plannedMinutes = plannedMinutesOf(shift);
          const plannedCost = shift.price || 0;

          perDay[date].plannedMinutes += plannedMinutes;
          perDay[date].plannedCost += plannedCost;

          // Une absence payée pèse dans les heures et le coût mais ne sera jamais pointée :
          // la compter dans le dénominateur laisserait toute journée contenant un congé
          // marquée "partiel" à vie. Seuls les shifts réellement pointables comptent.
          const isAbsence = shift.shyftType === 2 || !!shift.dayoff;
          perDay[date].countedShifts += 1;
          if (!isAbsence) {
            perDay[date].clockableShifts += 1;
          }

          // Le taux du shift prime sur celui de l'utilisateur : V3 ne renseigne `user.hourlyRate`
          // qu'à partir du premier shift rencontré dans la semaine, ce qui fausse les shifts
          // facturés sur un autre skill ou un contrat qui a changé en cours de semaine.
          const hourlyRate = shift.hourlyRate ?? shiftsByUser.user?.hourlyRate;
          const clockings = shift.clocking;
          // La complétude du pointage ne dépend que des pointages. Un taux horaire absent est
          // un trou de données de paie, pas un pointage manquant (BUG-4849).
          const fullyClocked = !!clockings && clockings.length > 0 && clockings.every(isClockingClosed);

          if (fullyClocked && clockings) {
            const clockedMinutes = clockings.reduce((total, item) => total + (item.worktime || 0), 0);
            perDay[date].realMinutes += clockedMinutes;
            // Le temps presté est connu, son prix pas toujours : sans taux on retombe sur le
            // prix planifié, que V3 a calculé avec le bon taux par shift.
            perDay[date].realCost += hourlyRate ? (clockedMinutes / 60) * hourlyRate : plannedCost;
            if (!isAbsence) {
              perDay[date].clockedShifts += 1;
            }
          } else {
            perDay[date].realMinutes += plannedMinutes;
            perDay[date].realCost += plannedCost;
          }
        });
    });

    return perDay;
  }, [days, activeSection, filteredShiftsByUsers]);

  const productivityCoefficient = activeDepartment?.scheduleParams?.coefficient || 1;
  const productivityDefaultHours = activeDepartment?.scheduleParams?.default_hours || 0;

  let shyftTypes = [1];
  if (showAbsences) {
    shyftTypes = [1, 2];
  } else {
    shyftTypes = [1];
  }

  /** Use days order (same as columns) so turnover and all row data align by date, not by index */
  const dayDates = days.map((d) => d.date_string);
  const valuesForSameDay = turnover
    ? dayDates.map((dateString) => {
        const timestamp = moment(dateString).startOf('day').unix();
        if (turnover.hasOwnProperty(timestamp)) {
          return turnover[timestamp] || null;
        }
        return null;
      })
    : [];

  /** Pas de ligne "aujourd'hui" réservée sur une semaine qui ne contient pas la date du jour. */
  const hasToday = dayDates.includes(todayString);

  const figuresOf = (dateStr: string) => figuresPerDay[dateStr] ?? emptyFigures();
  /** Série affichée par défaut : pointée là où elle existe, planifiée ailleurs. */
  const actualCost = (dateStr: string) => figuresOf(dateStr).realCost;
  const actualMinutes = (dateStr: string) => figuresOf(dateStr).realMinutes;
  const isDayClocked = (dateStr: string) => figuresOf(dateStr).clockedShifts > 0;
  const isDayPartiallyClocked = (dateStr: string) => {
    const figures = figuresOf(dateStr);
    return figures.clockedShifts > 0 && figures.clockedShifts < figures.clockableShifts;
  };
  /**
   * V3 remet `shift.price` à 0 quand le lecteur n'a pas le droit `show_prices_info`, sans
   * neutraliser le taux horaire. Un coût planifié nul sur une journée staffée n'est donc pas
   * un chiffre, c'est une valeur masquée : on ne l'affiche ni en contrefactuelle ni en ratio.
   */
  const hasPlannedCost = (dateStr: string) => figuresOf(dateStr).plannedCost > 0;

  const turnoverOf = (index: number) => {
    const data = valuesForSameDay[index];
    return data && data.value !== null && data.value !== 0 ? (data.value as number) : null;
  };

  const plannedRatios = dayDates.map((dateStr, index) => {
    const value = turnoverOf(index);
    if (value === null || !hasPlannedCost(dateStr)) return null;
    return (figuresOf(dateStr).plannedCost / value) * 100;
  });

  const realRatios = dayDates.map((dateStr, index) => {
    const value = turnoverOf(index);
    return value === null ? null : (figuresOf(dateStr).realCost / value) * 100;
  });

  const productivity = dayDates.map((dateStr, index) => {
    const data = valuesForSameDay[index];
    const productivityCalculationType =
      activeDepartment?.scheduleParams?.productivity_calculation_type || 'HOURS_WORKED';
    if (data && data.value !== null) {
      const hours = actualMinutes(dateStr) / 60;
      const cost = actualCost(dateStr);
      if (productivityCalculationType === 'HOURS_WORKED') {
        return Number(Number(data.value / (hours + productivityDefaultHours)) * productivityCoefficient).toFixed(2);
      }
      return Number(Number(data.value / (cost + productivityDefaultHours)) * productivityCoefficient).toFixed(2);
    }
    return null;
  });

  const allEmpty =
    valuesForSameDay.every((v) => v == null || v.value == null) &&
    dayDates.every((dateStr) => actualMinutes(dateStr) === 0) &&
    dayDates.every((dateStr) => actualCost(dateStr) === 0);

  const hasTurnover = valuesForSameDay.some((data) => data != null && data.value !== null);

  const formatCurrency = (value: number) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: activeDepartment?.currency || 'EUR',
    })
      .format(Math.abs(value))
      .slice(1)
      .replace(/[,.]/g, (match) => (match === ',' ? '.' : ','))
      .replace(/(?:\.(?:00)+|,(?:00)+)$/, '');

    return `${value < 0 ? '-' : ''}${formatted}€`;
  };

  const formatPercent = (value: number) => `${value.toFixed(2)}%`;
  const formatSignedPercent = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  const formatSignedCurrency = (value: number) => `${value > 0 ? '+' : ''}${formatCurrency(value)}`;

  /** Libellé de la ligne secondaire quand la journée n'a aucun pointage clôturé. */
  const plannedTag = t('SCHEDULE.STATS.PLANNED_TAG');
  const plannedShiftsTag = t('SCHEDULE.STATS.PLANNED_SHIFTS_TAG');
  const partialSuffix = ` (${t('SCHEDULE.STATS.PARTIALLY_CLOCKED')})`;

  const withPartial = (label: string, dateStr: string) =>
    isDayPartiallyClocked(dateStr) ? `${label}${partialSuffix}` : label;

  const turnoverRow: StatRow = {
    id: 'turnover',
    title: t('SCHEDULE.STATS.DAY_TURNOVER'),
    height: ROW_HEIGHT_SIMPLE,
    cells: valuesForSameDay.map((data) => {
      if (!data || data.value === null || data.value === undefined) {
        return { value: null };
      }
      return {
        value: `${Number(data.value).toFixed(2)}€`,
        color: data.type === 'real' ? colors.green : colors.blueLightPastel,
        ai: !!data.ai && data.type === 'provisional',
      };
    }),
  };

  const hoursRow: StatRow = {
    id: 'hours',
    title: t('SCHEDULE.STATS.HOURS'),
    height: ROW_HEIGHT_WITH_SUB,
    cells: dayDates.map((dateStr) => {
      const figures = figuresOf(dateStr);
      if (figures.countedShifts === 0) {
        return { value: null };
      }
      return {
        value: minutesToHoursAndOrMinutes(figures.realMinutes),
        sub: isDayClocked(dateStr)
          ? withPartial(
              `${t('SCHEDULE.STATS.PLANNED_PREFIX')} ${minutesToHoursAndOrMinutes(figures.plannedMinutes)}`,
              dateStr,
            )
          : plannedTag,
      };
    }),
  };

  const averageCostRow: StatRow = {
    id: 'average',
    title: t('SCHEDULE.STATS.AVERAGE_COST'),
    height: ROW_HEIGHT_SIMPLE,
    cells: dayDates.map((dateStr) => {
      const minutes = actualMinutes(dateStr);
      if (minutes === 0) {
        return { value: null };
      }
      return { value: `${formatCurrency(actualCost(dateStr) / (minutes / 60))}/${t('GLOBAL.HOURS_SHORT')}` };
    }),
  };

  const costRow: StatRow = {
    id: 'cost',
    title: t('SCHEDULE.STATS.COST'),
    height: ROW_HEIGHT_WITH_SUB,
    cells: dayDates.map((dateStr) => {
      const figures = figuresOf(dateStr);
      if (figures.countedShifts === 0) {
        return { value: null };
      }
      if (!isDayClocked(dateStr)) {
        return { value: formatCurrency(figures.realCost), sub: plannedTag };
      }
      return {
        value: formatCurrency(figures.realCost),
        sub: hasPlannedCost(dateStr)
          ? withPartial(`${t('SCHEDULE.STATS.PLANNED_PREFIX')} ${formatCurrency(figures.plannedCost)}`, dateStr)
          : null,
      };
    }),
  };

  const ratioRow: StatRow = {
    id: 'ratio',
    title: t('SCHEDULE.STATS.RATIO'),
    height: ROW_HEIGHT_RATIO,
    control: (
      <Segmented
        size="small"
        value={ratioBasis}
        onChange={(value) => setRatioBasis(value as RatioBasis)}
        options={[
          { label: t('SCHEDULE.STATS.BASIS_REAL'), value: 'real' },
          { label: t('SCHEDULE.STATS.BASIS_PLANNED'), value: 'planned' },
          { label: t('SCHEDULE.STATS.BASIS_GAP'), value: 'gap' },
        ]}
      />
    ),
    cells: dayDates.map((dateStr, index) => {
      const planned = plannedRatios[index];
      const real = realRatios[index];
      if (real === null) {
        return { value: null };
      }

      const clocked = isDayClocked(dateStr);

      if (ratioBasis === 'gap') {
        if (!clocked) {
          return { value: null, sub: plannedShiftsTag };
        }
        if (planned === null) {
          return { value: null };
        }
        const gap = real - planned;
        const gapCost = figuresOf(dateStr).realCost - figuresOf(dateStr).plannedCost;
        return {
          value: formatSignedPercent(gap),
          sub: withPartial(formatSignedCurrency(gapCost), dateStr),
          color: gap > 0 ? colors.red : colors.green,
        };
      }

      if (ratioBasis === 'real') {
        if (!clocked) {
          return { value: formatPercent(real), sub: plannedShiftsTag };
        }
        return {
          value: formatPercent(real),
          sub:
            planned === null
              ? null
              : withPartial(`${t('SCHEDULE.STATS.PLANNED_PREFIX')} ${formatPercent(planned)}`, dateStr),
        };
      }

      if (planned === null) {
        return { value: null, sub: clocked ? null : plannedShiftsTag };
      }

      return {
        value: formatPercent(planned),
        sub: clocked
          ? withPartial(`${t('SCHEDULE.STATS.REAL_PREFIX')} ${formatPercent(real)}`, dateStr)
          : plannedShiftsTag,
      };
    }),
  };

  const productivityRow: StatRow = {
    id: 'productivity',
    title: t('SCHEDULE.STATS.PRODUCTIVITY'),
    height: ROW_HEIGHT_SIMPLE,
    cells: productivity.map((value) => ({ value: value === null ? null : Number(value).toFixed(2) })),
  };

  const rows: StatRow[] = [
    ...(hasTurnover ? [turnoverRow] : []),
    hoursRow,
    ...(dayDates.some((dateStr) => actualCost(dateStr) !== 0) ? [averageCostRow, costRow] : []),
    ...(hasTurnover ? [ratioRow, productivityRow] : []),
  ];

  const totalTurnoverWeek = Number(
    valuesForSameDay
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((accumulator, currentValue) => accumulator + currentValue.value, 0),
  ).toFixed(2);
  const totalCostWeek = Number(dayDates.reduce((sum, dateStr) => sum + actualCost(dateStr), 0)).toFixed(2);
  const totalHoursWeek = Number(dayDates.reduce((sum, dateStr) => sum + actualMinutes(dateStr) / 60, 0)).toFixed(2);
  const totalProductivity = Number(
    productivity
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((result: number, value) => result + Number(value), 0),
  ).toFixed(2);

  const totalAverageCostWeek = Number(totalCostWeek) / Number(totalHoursWeek);

  /**
   * Le ratio d'en-tête suit la base choisie sur la ligne. En "prévisionnel" il porte sur la
   * semaine entière ; en "réel" et en "écart" il ne porte que sur les jours qui ont au moins
   * un pointage clôturé, sans quoi on comparerait du réel partiel à un CA de semaine complète.
   */
  const weekRatio = useMemo(() => {
    const basisLabel = t(`SCHEDULE.STATS.HEADER_BASIS_${ratioBasis.toUpperCase()}`);
    const empty = { value: null as number | null, basisLabel };

    const scope = ratioBasis === 'planned' ? dayDates : dayDates.filter((dateStr) => isDayClocked(dateStr));
    const scopedTurnover = scope.reduce((sum, dateStr) => sum + (turnoverOf(dayDates.indexOf(dateStr)) ?? 0), 0);

    if (scope.length === 0 || scopedTurnover === 0) {
      return empty;
    }

    const scopedPlanned = scope.reduce((sum, dateStr) => sum + figuresOf(dateStr).plannedCost, 0);
    const scopedReal = scope.reduce((sum, dateStr) => sum + figuresOf(dateStr).realCost, 0);
    const plannedRatio = (scopedPlanned / scopedTurnover) * 100;
    const realRatio = (scopedReal / scopedTurnover) * 100;

    if (ratioBasis === 'real') {
      return { value: realRatio, basisLabel };
    }

    // Sans coût planifié exploitable (droit "prix" retiré), ni le prévisionnel ni l'écart
    // ne veulent dire quoi que ce soit.
    if (scopedPlanned === 0) {
      return empty;
    }

    return { value: ratioBasis === 'planned' ? plannedRatio : realRatio - plannedRatio, basisLabel };
  }, [ratioBasis, dayDates, figuresPerDay, valuesForSameDay, t]);

  const exceedingMinutes = shiftsByUsers
    .map(({ user, shifts }) => ({
      user,
      shifts: shifts
        .filter(
          (shift) =>
            (!activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
              shift.shyftType &&
              shyftTypes.includes(shift.shyftType) &&
              shift.userRecordId !== null) ||
            (activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
              shift.shyftType &&
              shyftTypes.includes(shift.shyftType)) ||
            shift.userRecordId === null,
        )
        .filter((shift) => shift.hide == false),
    }))
    .reduce((result, item) => {
      const userMaxWeekMinutes = item.user.maxWeekMinutes || 0;
      if (userMaxWeekMinutes == 0) return result;
      let totalUserMinutes = 0;

      item.shifts.forEach((shift) => {
        if (!shift || !shift.start || !shift.end) return;

        const shiftStart = moment.unix(shift.start);
        const shiftEnd = moment.unix(shift.end);
        const unpaidPause = shift.pause?.unpaid;
        const dayKey = shiftStart.format('YYYY-MM-DD');
        const turnoverOfDay = turnover ? turnover[moment(dayKey).startOf('day').unix()] : null;

        const durationInMinutes = shiftEnd.diff(shiftStart, 'minutes', true) - (unpaidPause || 0) / 60;

        if (turnoverOfDay && turnoverOfDay.type == 'real' && !shift.approved) {
          totalUserMinutes += 0;
        } else {
          totalUserMinutes += durationInMinutes;
        }
      });

      if (totalUserMinutes > 0) {
        result += totalUserMinutes - userMaxWeekMinutes;
      }

      return result;
    }, 0);

  return (
    <div className={className}>
      {loadingStats || isLoading ? (
        <Spin className="loading" spinning={loadingStats} />
      ) : (
        <>
          <div className="top" style={{ padding: allEmpty ? '10px 0' : '20px 0' }}>
            <div className="left">
              <h4 className="title">{t('SCHEDULE.STATS.WEEK_RATIO')}</h4>
            </div>
            <div className="right">
              {hasTurnover && (
                <div className="indicator">
                  <div className="title">{t('SCHEDULE.STATS.WEEK_TURNOVER')}</div>
                  {!allEmpty && <div className="value">{formatCurrency(Number(totalTurnoverWeek))}</div>}
                </div>
              )}
              <div className="indicator">
                <div className="title">{t('SCHEDULE.STATS.COST')}</div>
                {!allEmpty && <div className="value">{formatCurrency(Number(totalCostWeek))}</div>}
              </div>
              <div className="indicator">
                <div className="title">{t('SCHEDULE.STATS.WORKED_HOURS')}</div>
                {!allEmpty && (
                  <div className="value">{minutesToHoursAndOrMinutes(Number(totalHoursWeek) * 60) || '-'}</div>
                )}
              </div>
              <div className="indicator">
                <div className="title">{t('SCHEDULE.STATS.AVERAGE_COST')}</div>
                {!allEmpty && (
                  <div className="value">
                    {isNaN(Number(totalAverageCostWeek))
                      ? '-'
                      : `${formatCurrency(Number(totalAverageCostWeek))}/${t('GLOBAL.HOURS_SHORT')}`}
                  </div>
                )}
              </div>
              {hasTurnover && (
                <div className="indicator">
                  <div className="title">{t('SCHEDULE.STATS.AVERAGE_PRODUCTIVITY') || '-'}</div>
                  {!allEmpty && (
                    <div className="value">
                      {isNaN(
                        Number(
                          Number(totalProductivity) /
                            Object.values(productivity).filter((value) => value !== null).length,
                        ),
                      )
                        ? '-'
                        : Number(
                            Number(totalProductivity) /
                              Object.values(productivity).filter((value) => value !== null).length,
                          ).toFixed(2)}
                    </div>
                  )}
                </div>
              )}
              {hasTurnover && (
                <div className="indicator">
                  <div className="title">{t('SCHEDULE.STATS.REAL_PRODUCTIVITY') || '-'}</div>
                  {!allEmpty && !realProductivityLoading && realProductivity && (
                    <div className="value">{realProductivity.productivity ?? '-'}</div>
                  )}
                </div>
              )}
              {hasTurnover && (
                <div className="indicator">
                  <div className="title">{t('SCHEDULE.STATS.RATIO')}</div>
                  {!allEmpty && (
                    <>
                      <div
                        className={`value ${
                          weekRatio.value === null
                            ? 'neutral'
                            : ratioBasis === 'gap'
                            ? weekRatio.value > 0
                              ? 'negative'
                              : 'positive'
                            : 'positive'
                        }`}
                      >
                        {weekRatio.value === null
                          ? '-'
                          : ratioBasis === 'gap'
                          ? formatSignedPercent(weekRatio.value)
                          : formatPercent(weekRatio.value)}
                      </div>
                      <div className="basis">{weekRatio.basisLabel}</div>
                    </>
                  )}
                </div>
              )}
              <div className="indicator">
                <div className="title">{t('SCHEDULE.STATS.OVERBOOKING')}</div>
                {!allEmpty && (
                  <div
                    className={`value ${
                      exceedingMinutes == 0 ? 'neutral' : exceedingMinutes > 0 ? 'negative' : 'positive'
                    }`}
                  >
                    {minutesToHoursAndOrMinutes(Number(exceedingMinutes))}
                    {!isNaN(Number(totalAverageCostWeek * (exceedingMinutes / 60))) && (
                      <span>({formatCurrency(Number(totalAverageCostWeek * (exceedingMinutes / 60)))})</span>
                    )}
                  </div>
                )}
              </div>
              <div className="indicator">
                <div className="title"></div>
                <div className="value"></div>
              </div>
              {!hasTurnover && (
                <>
                  <div className="indicator">
                    <div className="title"></div>
                    <div className="value"></div>
                  </div>
                  <div className="indicator">
                    <div className="title"></div>
                    <div className="value"></div>
                  </div>
                </>
              )}
            </div>
          </div>
          {allEmpty ? (
            <div className="bottom">
              <span className="no-data">{t('SCHEDULE.STATS.NO_DATA')}</span>
            </div>
          ) : (
            <div className="bottom">
              <div className="left">
                {rows.map((row) => (
                  <div key={row.id} className="row-label" style={{ height: row.height }}>
                    <span className="title">{row.title}</span>
                    {row.control}
                  </div>
                ))}
                {hasToday && <div className="row-label today-spacer" style={{ height: ROW_HEIGHT_SIMPLE }} />}
              </div>
              <div className="right">
                {days.map((day, index) => (
                  <div key={day.date_string} className={`day ${day.date_string === todayString ? 'today' : ''}`}>
                    {rows.map((row) => {
                      const cell = row.cells[index];
                      return (
                        <div key={`${row.id}-${day.date_string}`} className="field" style={{ height: row.height }}>
                          <span className="main" style={{ color: cell?.color || '#000' }}>
                            {cell?.value ?? '-'}
                            {cell?.ai ? <AiTag /> : ''}
                          </span>
                          {cell?.sub ? <span className="sub">{cell.sub}</span> : null}
                        </div>
                      );
                    })}
                    {hasToday && (
                      <div className="field today-label" style={{ height: ROW_HEIGHT_SIMPLE }}>
                        {day.date_string === todayString ? (
                          <span className="sub">{t('SCHEDULE.STATS.TODAY')}</span>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
                {!!activeDepartment?.scheduleParams?.sidebarCounters && <div className="counters"></div>}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default styled(ScheduleStats)`
  display: flex;
  flex-direction: column;

  .loading {
    margin-bottom: 10px;
  }

  .top {
    background-color: #fafafa;
    display: flex;
    align-items: center;
    border-bottom: 1px solid ${colors.blueLight};

    .left {
      width: 210px;

      .title {
        font-weight: bold;
        margin: 0;
        padding: 0 10px;
      }
    }

    .right {
      flex: 1;
      display: flex;
      align-items: center;

      .indicator {
        text-align: center;
        flex: 1;

        .title  {
          font-weight: bold;
        }

        .value {
          font-size: 16px;
          font-weight: bold;

          &.neutral {
            color: '#000';
          }
          &.positive {
            color: ${colors.green};
          }
          &.negative {
            color: ${colors.red};
          }
        }

        .basis {
          font-size: 11px;
          color: ${colors.grey};
          line-height: 1.2;
        }
      }
    }
  }

  .bottom {
    display: flex;
    align-items: flex-start;
    padding: 10px 0 6px;
    justify-content: center;

    .no-data {
      color: ${colors.grey};
      font-weight: bold;
      font-size: 16px;
    }

    .left {
      width: 210px;
      display: flex;
      flex-direction: column;
      padding: 0 10px;
      border-right: 1px solid #efefef;
      gap: 10px;

      .row-label {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;

        .title {
          line-height: 1.2;
        }
      }

      .today-spacer {
        border: none;
      }

      /* Sélecteur de base du ratio : palette Shyfter et gabarit plus compact que le
         "small" d'antd, pour qu'il tienne sous le libellé sans pousser la ligne. */
      .ant-segmented {
        align-self: flex-start;
        background-color: ${colors.greyLight};
        padding: 2px;
        border-radius: 4px;
        font-size: 10px;

        .ant-segmented-item {
          color: ${colors.grey};
          border-radius: 3px;

          &:hover:not(.ant-segmented-item-selected):not(.ant-segmented-item-disabled) {
            color: ${colors.blue};
            background-color: transparent;
          }
        }

        .ant-segmented-item-label {
          min-height: 18px;
          line-height: 18px;
          padding: 0 7px;
        }

        .ant-segmented-item-selected {
          color: #fff;
          background-color: ${colors.green};
          box-shadow: none;
        }

        .ant-segmented-thumb {
          background-color: ${colors.green};
          border-radius: 3px;
          box-shadow: none;
        }
      }
    }

    .right {
      flex: 1;
      display: flex;

      .day {
        flex: 1;
        text-align: center;
        display: flex;
        flex-direction: column;
        gap: 10px;
        border-right: 1px solid #efefef;

        /* Frontière entre ce qui est consolidé et ce qui bouge encore : tout ce qui est à
           gauche est terminé, aujourd'hui et les jours suivants continueront d'évoluer.
           Rien ne s'affiche sur une semaine qui ne contient pas la date du jour. */
        &.today {
          border-left: 2px dashed ${colors.blue};
        }

        .field {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;

          .main {
            display: flex;
            align-items: center;
            gap: 5px;
            justify-content: center;
            line-height: 1.2;
            font-size: 12px;
          }

          .sub {
            font-size: 10px;
            color: ${colors.grey};
            line-height: 1.2;
          }
        }
      }

      .counters {
        flex: 1;
      }
    }
  }
`;
