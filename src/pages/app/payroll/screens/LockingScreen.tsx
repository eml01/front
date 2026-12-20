import { useAppState } from '@/hooks/use-app-state';
import { handleError } from '@/utils';
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import { faClockRotateLeft, faLock, faLockOpen } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { message } from 'antd';
import moment from 'moment';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { LockCoverage, LockScope, LockState, LockYear, getLockState, getLockYear, saveLock } from '../api/locks';
import {
  Btn,
  Card,
  CardHead,
  Divider,
  LinkBtn,
  MonthStepper,
  Overline,
  PageHead,
  PageSubtitle,
  PageTitle,
  Spinner,
  Stack,
  Toggle,
} from '../components/ui';
import LockHistoryModal from './LockHistoryModal';

/* ------------------------------------------------------------------ layout */

const LockingColumns = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.15fr 1.15fr;
  gap: 20px;
  align-items: start;

  @media screen and (max-width: 1400px) {
    grid-template-columns: 1fr 1fr;
  }

  @media screen and (max-width: 1000px) {
    grid-template-columns: 1fr;
  }
`;

const HeadActions = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
`;

/* ------------------------------------------------------------- mois par mois */

const MonthGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
`;

const MonthTile = styled.button<{ tone: 'locked' | 'partial' | 'open'; selected?: boolean; future?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 6px;
  border-radius: 12px;
  cursor: pointer;
  background: ${({ tone, selected }) => {
    if (selected) return 'var(--accent)';
    if (tone === 'locked') return 'var(--shy-green-light)';
    if (tone === 'partial') return 'var(--bg-warning-soft)';
    return 'var(--shy-grey-50)';
  }};
  border: 1px solid
    ${({ tone, selected }) =>
      selected ? 'var(--accent)' : tone === 'partial' ? 'var(--status-orange)' : 'transparent'};
  box-shadow: ${({ selected }) => (selected ? '0 0 0 3px rgba(34, 239, 132, 0.22)' : 'none')};

  .label {
    font-size: 13px;
    font-weight: 600;
    color: ${({ tone, selected, future }) => {
      if (selected) return 'var(--shy-grey-900)';
      if (future) return 'var(--fg-3)';
      if (tone === 'open') return 'var(--fg-2)';
      return 'var(--fg-1)';
    }};
  }

  .icons {
    display: flex;
    gap: 5px;
    font-size: 9px;
  }
`;

const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 10px;
  font-weight: 300;
  color: var(--fg-2);

  span.item {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  span.swatch {
    width: 9px;
    height: 9px;
    border-radius: 3px;
    display: block;
  }

  span.dots {
    display: flex;
    gap: 3px;
  }

  span.dot {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    display: block;
  }
`;

const WholeMonth = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--shy-green-light);

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
  }

  .detail {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .switch {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    color: var(--shy-green-dark);
    font-size: 11px;
  }
`;

const MonthStats = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-1);
  font-size: 11px;
  font-weight: 300;
  color: var(--fg-2);

  strong {
    font-weight: 600;
    color: var(--fg-1);
    font-variant-numeric: tabular-nums;
  }
`;

/* ------------------------------------------------------------- par semaine */

const WeekRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--shy-grey-150);

  &:last-child {
    border-bottom: none;
  }

  .number {
    font-size: 14px;
    font-weight: 600;
  }

  .range {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .straddles {
    color: var(--status-orange);
    font-weight: 600;
  }

  .switches {
    display: flex;
    gap: 34px;
  }
`;

/* ---------------------------------------------------------------- par jour */

const DayGridWrapper = styled.div`
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
`;

const DayGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
`;

const WeekdayLabel = styled.div`
  text-align: center;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--shy-grey-400);
`;

const DayCell = styled.button<{ tone: 'locked' | 'weekend' | 'partial' | 'open'; selected?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 8px 0 7px;
  border-radius: 10px;
  cursor: pointer;
  background: ${({ tone }) => {
    if (tone === 'locked') return 'var(--shy-green-light)';
    if (tone === 'weekend') return 'var(--shy-green-light-2)';
    if (tone === 'partial') return 'var(--bg-warning-soft)';
    return 'var(--shy-grey-50)';
  }};
  border: 1px solid
    ${({ tone, selected }) =>
      selected ? 'var(--accent)' : tone === 'partial' ? 'var(--status-orange)' : 'transparent'};
  box-shadow: ${({ selected }) => (selected ? '0 0 0 3px rgba(34, 239, 132, 0.22)' : 'none')};

  .day {
    font-size: 13px;
    font-weight: 600;
    color: ${({ tone }) => (tone === 'open' ? 'var(--fg-2)' : 'var(--fg-1)')};
    font-variant-numeric: tabular-nums;
  }

  .dots {
    display: flex;
    gap: 3px;
  }

  .dot {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    display: block;
  }
`;

const DayMenu = styled.div`
  width: 242px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--border-1);
  box-shadow: 0 12px 32px rgba(31, 44, 61, 0.1), 0 4px 8px rgba(31, 44, 61, 0.05);
  overflow: hidden;

  .menu-title {
    padding: 10px 14px;
    border-bottom: 1px solid var(--border-1);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
  }

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 14px;
    border: none;
    background: none;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);
    text-align: left;
    cursor: pointer;

    &:hover {
      background: var(--shy-green-light);
    }

    svg {
      width: 14px;
      font-size: 11px;
      color: var(--fg-2);
    }
  }
`;

const WEEKDAYS = Array.from({ length: 7 }, (_, index) => moment().isoWeekday(index + 1).format('dd'));

const MONTH_LABELS = moment.monthsShort();

interface LockDay {
  key: string;
  day: number;
  weekday: number;
  weekend: boolean;
  planning: boolean;
  clocking: boolean;
}

const dayTone = (day: LockDay) => {
  if (day.planning && day.clocking) return day.weekend ? ('weekend' as const) : ('locked' as const);
  if (day.planning || day.clocking) return 'partial' as const;
  return 'open' as const;
};

/** La couverture de l'API se lit avec les trois tons du design. */
const coverageTone = (coverage: LockCoverage) =>
  coverage === 'full' ? ('locked' as const) : coverage === 'partial' ? ('partial' as const) : ('open' as const);

const Loader = styled.div`
  display: flex;
  justify-content: center;
  padding: 60px;
`;

const LockingScreen: React.FC = () => {
  const { t } = useTranslation();
  const { activeDepartmentId } = useAppState();
  const [historyOpen, setHistoryOpen] = useState(false);
  /** Le mois clos par defaut est le precedent : c'est celui qu'on verrouille. */
  /** Le mois demande dans l'URL, quand on arrive depuis la cloture. */
  const askedMonth = (() => {
    const asked = new URLSearchParams(window.location.search).get('month');

    return asked && moment(asked, 'YYYY-MM', true).isValid() ? asked : null;
  })();
  const [month, setMonth] = useState(() => askedMonth ?? moment().subtract(1, 'month').format('YYYY-MM'));
  const [year, setYear] = useState(() =>
    moment(askedMonth ?? undefined)
      .subtract(askedMonth ? 0 : 1, 'month')
      .year(),
  );
  const [state, setState] = useState<LockState | null>(null);
  const [summary, setSummary] = useState<LockYear | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openDay, setOpenDay] = useState<string | null>(null);

  const refresh = useCallback(
    (targetMonth: string, targetYear: number) => {
      setLoading(true);
      Promise.all([getLockState(targetMonth), getLockYear(targetYear)])
        .then(([lockState, lockYear]) => {
          setState(lockState);
          setSummary(lockYear);
        })
        .catch((error) => handleError(error))
        .finally(() => setLoading(false));
    },
    // departmentId est injecte par le helper api() : il faut recharger quand il change.
    [activeDepartmentId],
  );

  useEffect(() => {
    refresh(month, year);
  }, [refresh, month, year]);

  const monthMoment = useMemo(() => moment(month, 'YYYY-MM'), [month]);
  const monthLabel = monthMoment.format('MMMM YYYY');

  const days: LockDay[] = useMemo(() => {
    if (!state) return [];
    const start = monthMoment.clone().startOf('month');

    return Array.from({ length: monthMoment.daysInMonth() }, (_, index) => {
      const date = start.clone().add(index, 'day');
      const key = date.format('YYYY-MM-DD');

      return {
        key,
        day: date.date(),
        weekday: date.isoWeekday(),
        weekend: date.isoWeekday() >= 6,
        planning: state.scopes.planning.days[key] ?? false,
        clocking: state.scopes.clocking.days[key] ?? false,
      };
    });
  }, [state, monthMoment]);

  const weeks = useMemo(() => {
    if (!state) return [];

    const monthStart = monthMoment.clone().startOf('month');
    const monthEnd = monthMoment.clone().endOf('month');
    const result: {
      number: number;
      start: string;
      end: string;
      range: string;
      straddles: string | null;
      planning: boolean;
      clocking: boolean;
    }[] = [];

    const cursor = monthStart.clone().startOf('isoWeek');
    while (cursor.isSameOrBefore(monthEnd, 'day')) {
      const start = cursor.clone();
      const end = cursor.clone().endOf('isoWeek');

      // Etat lu sur les jours de la semaine tombant dans le mois affiche : le
      // back ne renvoie que ce mois.
      const inMonth: string[] = [];
      for (let index = 0; index < 7; index += 1) {
        const date = start.clone().add(index, 'day');
        if (date.isBetween(monthStart, monthEnd, 'day', '[]')) {
          inMonth.push(date.format('YYYY-MM-DD'));
        }
      }

      const locked = (scope: LockScope) => inMonth.every((date) => state.scopes[scope].days[date]);

      result.push({
        number: start.isoWeek(),
        start: start.format('YYYY-MM-DD'),
        end: end.format('YYYY-MM-DD'),
        range: `${start.format('DD MMM')} — ${end.format('DD MMM')}`,
        // Le debordement se dit, avec sa consequence : ces jours-la ne bougent pas
        // depuis ce mois-ci.
        straddles: start.isSame(end, 'month')
          ? null
          : t('payroll.locking.straddles', { month: end.format('MMMM') }),
        planning: locked('planning'),
        clocking: locked('clocking'),
      });

      cursor.add(1, 'week');
    }

    return result;
  }, [state, monthMoment, t]);

  const months = useMemo(
    () =>
      (summary?.months ?? []).map((entry, index) => ({
        label: MONTH_LABELS[index],
        month: entry.month,
        state:
          entry.planning === 'full' && entry.clocking === 'full'
            ? ('locked' as const)
            : entry.planning === 'none' && entry.clocking === 'none'
            ? ('open' as const)
            : ('partial' as const),
        planning: coverageTone(entry.planning),
        clocking: coverageTone(entry.clocking),
      })),
    [summary],
  );

  const wholeMonthPlanning = state?.scopes.planning.coverage === 'full';
  const wholeMonthClocking = state?.scopes.clocking.coverage === 'full';
  const lockedWeeks = weeks.filter((week) => week.planning && week.clocking).length;
  const lockedDays = days.filter((day) => day.planning && day.clocking).length;

  const apply = (payloads: Parameters<typeof saveLock>[0][]) => {
    if (payloads.length === 0) return;
    setSaving(true);

    payloads
      .reduce<Promise<LockState | null>>((chain, payload) => chain.then(() => saveLock(payload)), Promise.resolve(null))
      .then((next) => {
        if (next) setState(next);
        getLockYear(year)
          .then(setSummary)
          .catch(() => undefined);
        message.success(
          payloads[0].effect === 'lock' ? t('payroll.locking.locked-toast') : t('payroll.locking.unlocked-toast'),
        );
      })
      .catch((error) => handleError(error))
      .finally(() => setSaving(false));
  };

  const monthRange = () => ({
    startDate: monthMoment.clone().startOf('month').format('YYYY-MM-DD'),
    endDate: monthMoment.clone().endOf('month').format('YYYY-MM-DD'),
  });

  const setAllDays = (scope: LockScope, value: boolean) =>
    apply([{ scopes: [scope], granularity: 'month', effect: value ? 'lock' : 'unlock', ...monthRange() }]);

  const toggleWeek = (week: { number: number; start: string; end: string }, scope: LockScope, locked: boolean) =>
    apply([
      {
        scopes: [scope],
        granularity: 'week',
        effect: locked ? 'unlock' : 'lock',
        /*
         * La semaine ramenee au mois affiche : ses jours du mois voisin relevent de
         * la cloture de ce mois-la, et les geler depuis ici revenait a figer un mois
         * que personne n'a encore valide. C'est aussi ce que la ligne affiche comme
         * etat, qui n'a jamais lu que les jours du mois.
         */
        startDate: moment.max(moment(week.start), monthMoment.clone().startOf('month')).format('YYYY-MM-DD'),
        endDate: moment.min(moment(week.end), monthMoment.clone().endOf('month')).format('YYYY-MM-DD'),
      },
    ]);

  /** Le menu du jour pose l'etat cible : on n'envoie que les scopes qui bougent. */
  const setDay = (day: LockDay, planning: boolean, clocking: boolean) => {
    const changes: Parameters<typeof saveLock>[0][] = [];

    if (planning !== day.planning) {
      changes.push({
        scopes: ['planning'],
        granularity: 'day',
        effect: planning ? 'lock' : 'unlock',
        startDate: day.key,
        endDate: day.key,
      });
    }
    if (clocking !== day.clocking) {
      changes.push({
        scopes: ['clocking'],
        granularity: 'day',
        effect: clocking ? 'lock' : 'unlock',
        startDate: day.key,
        endDate: day.key,
      });
    }

    apply(changes);
    setOpenDay(null);
  };

  const selectedDay = days.find((day) => day.key === openDay) ?? null;

  const lockWholeMonth = () =>
    apply([{ scopes: ['planning', 'clocking'], granularity: 'month', effect: 'lock', ...monthRange() }]);

  return (
    <>
      <PageHead>
        <Stack gap={6}>
          <PageTitle>{t('payroll.locking.title')}</PageTitle>
          <PageSubtitle>
            {t('payroll.locking.subtitle')}
          </PageSubtitle>
        </Stack>
        <HeadActions>
          <LinkBtn type="button" onClick={() => setHistoryOpen(true)}>
            <FontAwesomeIcon icon={faClockRotateLeft} style={{ fontSize: 11, marginRight: 7 }} />
            {t('payroll.locking.history')}
          </LinkBtn>
          <Btn type="button" variant="primary" big disabled={saving || loading} onClick={lockWholeMonth}>
            <FontAwesomeIcon icon={faLock} style={{ fontSize: 11 }} />
            {t('payroll.locking.lock-month', { month: monthLabel })}
          </Btn>
        </HeadActions>
      </PageHead>

      {loading && !state ? (
        <Card padded>
          <Loader>
            <Spinner size={26} />
          </Loader>
        </Card>
      ) : (
        <LockingColumns>
          {/* Mois par mois */}
          <Card padded>
            <Stack gap={18}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Overline>{t('payroll.locking.month-by-month')}</Overline>
                <MonthStepper
                  label={String(year)}
                  onPrevious={() => setYear(year - 1)}
                  onNext={() => setYear(year + 1)}
                />
              </div>

              <MonthGrid>
                {months.map((entry) => {
                  const selected = entry.month === month;
                  const future = moment(entry.month, 'YYYY-MM').isSameOrAfter(moment(), 'month');
                  const iconColor = (tone: 'locked' | 'partial' | 'open') =>
                    tone === 'locked'
                      ? 'var(--shy-green-dark)'
                      : tone === 'partial'
                      ? 'var(--status-orange)'
                      : future
                      ? 'var(--shy-grey-200)'
                      : 'var(--shy-grey-300)';

                  return (
                    <MonthTile
                      key={entry.month}
                      type="button"
                      tone={entry.state}
                      future={future}
                      selected={selected}
                      onClick={() => setMonth(entry.month)}
                    >
                      <span className="label">{entry.label}</span>
                      <span className="icons">
                        <FontAwesomeIcon
                          icon={faCalendar}
                          style={{ color: selected ? 'var(--shy-grey-900)' : iconColor(entry.planning) }}
                          title={t('payroll.locking.plannings')}
                        />
                        <FontAwesomeIcon
                          icon={faClock}
                          style={{ color: selected ? 'var(--shy-grey-900)' : iconColor(entry.clocking) }}
                          title={t('payroll.locking.clockings')}
                        />
                      </span>
                    </MonthTile>
                  );
                })}
              </MonthGrid>

              <Legend>
                <span className="item">
                  <span
                    className="swatch"
                    style={{ background: 'var(--shy-green-light)', border: '1px solid var(--shy-grey-150)' }}
                  />
                  {t('payroll.locking.locked')}
                </span>
                <span className="item">
                  <span
                    className="swatch"
                    style={{ background: 'var(--bg-warning-soft)', border: '1px solid var(--status-orange)' }}
                  />
                  {t('payroll.locking.partial')}
                </span>
                <span className="item">
                  <span className="swatch" style={{ background: 'var(--shy-grey-100)' }} />
                  {t('payroll.locking.open')}
                </span>
              </Legend>

              <WholeMonth>
                <div className="text">
                  <span className="title">Tout {monthLabel}</span>
                  <span className="detail">
                    Applique aux {weeks.length} semaines et {days.length} jours
                  </span>
                </div>
                <div className="switch">
                  <FontAwesomeIcon icon={faCalendar} />
                  <Toggle
                    on={Boolean(wholeMonthPlanning)}
                    onClick={() => !saving && setAllDays('planning', !wholeMonthPlanning)}
                    label={t('payroll.locking.lock-month-planning')}
                  />
                </div>
                <div className="switch">
                  <FontAwesomeIcon icon={faClock} />
                  <Toggle
                    on={Boolean(wholeMonthClocking)}
                    onClick={() => !saving && setAllDays('clocking', !wholeMonthClocking)}
                    label={t('payroll.locking.lock-month-clockings')}
                  />
                </div>
              </WholeMonth>

              <MonthStats>
                <span>
                  {t('payroll.locking.stat-weeks')}{' '}
                  <strong>
                    {lockedWeeks}/{weeks.length}
                  </strong>
                </span>
                <span>
                  {t('payroll.locking.stat-days')}{' '}
                  <strong>
                    {lockedDays}/{days.length}
                  </strong>
                </span>
                <span>
                  {t('payroll.locking.stat-closing')}{' '}
                  <strong>{monthMoment.clone().endOf('month').format('DD/MM/YYYY')}</strong>
                </span>
              </MonthStats>
            </Stack>
          </Card>

          {/* Par semaine */}
          <Card>
            <CardHead>
              <Overline>{t('payroll.locking.by-week')}</Overline>
              <div style={{ display: 'flex', gap: 26, fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
                <span>
                  <FontAwesomeIcon icon={faCalendar} style={{ marginRight: 5 }} />
                  {t('payroll.locking.planning')}
                </span>
                <span>
                  <FontAwesomeIcon icon={faClock} style={{ marginRight: 5 }} />
                  {t('payroll.locking.clockings')}
                </span>
              </div>
            </CardHead>
            {weeks.map((week) => (
              <WeekRow key={week.start}>
                <Stack gap={3}>
                  <span className="number">Semaine {week.number}</span>
                  <span className="range">
                    {week.range}
                    {week.straddles && <span className="straddles"> · {week.straddles}</span>}
                  </span>
                </Stack>
                <div className="switches">
                  <Toggle
                    on={week.planning}
                    onClick={() => !saving && toggleWeek(week, 'planning', week.planning)}
                    label={t('payroll.locking.lock-week-planning', { week: week.number })}
                  />
                  <Toggle
                    on={week.clocking}
                    onClick={() => !saving && toggleWeek(week, 'clocking', week.clocking)}
                    label={t('payroll.locking.lock-week-clockings', { week: week.number })}
                  />
                </div>
              </WeekRow>
            ))}
          </Card>

          {/* Par jour */}
          <Card>
            <CardHead>
              <Overline>{t('payroll.locking.by-day')}</Overline>
              <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
                {monthLabel} · {t('payroll.locking.day-hint')}
              </span>
            </CardHead>
            <DayGridWrapper>
              <DayGrid>
                {WEEKDAYS.map((weekday) => (
                  <WeekdayLabel key={weekday}>{weekday}</WeekdayLabel>
                ))}
              </DayGrid>
              <DayGrid>
                {days.length > 0 &&
                  Array.from({ length: days[0].weekday - 1 }, (_, index) => <div key={`pad-${index}`} />)}
                {days.map((day) => (
                  <DayCell
                    key={day.key}
                    type="button"
                    tone={dayTone(day)}
                    selected={openDay === day.key}
                    onClick={() => setOpenDay(openDay === day.key ? null : day.key)}
                  >
                    <span className="day">{day.day}</span>
                    <span className="dots">
                      <span
                        className="dot"
                        style={{ background: day.planning ? 'var(--accent)' : 'var(--shy-grey-200)' }}
                      />
                      <span
                        className="dot"
                        style={{ background: day.clocking ? 'var(--accent)' : 'var(--shy-grey-200)' }}
                      />
                    </span>
                  </DayCell>
                ))}
              </DayGrid>

              {selectedDay && (
                <DayMenu>
                  <div className="menu-title">{moment(selectedDay.key).format('dddd DD MMMM')}</div>
                  <button type="button" onClick={() => setDay(selectedDay, true, selectedDay.clocking)}>
                    <FontAwesomeIcon icon={faCalendar} />
                    {t('payroll.locking.lock-planning')}
                  </button>
                  <button type="button" onClick={() => setDay(selectedDay, selectedDay.planning, true)}>
                    <FontAwesomeIcon icon={faClock} />
                    {t('payroll.locking.lock-clockings')}
                  </button>
                  <button type="button" onClick={() => setDay(selectedDay, true, true)}>
                    <FontAwesomeIcon icon={faLock} />
                    {t('payroll.locking.lock-both')}
                  </button>
                  <button
                    type="button"
                    disabled={!selectedDay.planning && !selectedDay.clocking}
                    onClick={() => setDay(selectedDay, false, false)}
                  >
                    <FontAwesomeIcon icon={faLockOpen} />
                    {t('payroll.locking.unlock')}
                  </button>
                </DayMenu>
              )}

              <Divider />

              <Legend>
                <span className="item">
                  <span className="dots">
                    <span className="dot" style={{ background: 'var(--accent)' }} />
                    <span className="dot" style={{ background: 'var(--accent)' }} />
                  </span>
                  {t('payroll.locking.legend-both-locked')}
                </span>
                <span className="item">
                  <span
                    className="swatch"
                    style={{ background: 'var(--bg-warning-soft)', border: '1px solid var(--status-orange)' }}
                  />
                  {t('payroll.locking.partial')}
                </span>
                <span className="item">
                  <span className="swatch" style={{ background: 'var(--shy-grey-50)' }} />
                  {t('payroll.locking.open')}
                </span>
              </Legend>
            </DayGridWrapper>
          </Card>
        </LockingColumns>
      )}

      <LockHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </>
  );
};

export default LockingScreen;
