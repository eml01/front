import AppContext from '@/pages/app/context';
import { faCalendar, faFileExcel, faFilePdf } from '@fortawesome/free-regular-svg-icons';
import {
  faChartColumn,
  faChevronDown,
  faCircleCheck,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tooltip } from 'antd';
import moment from 'moment';
import { usePayrollMonth } from '../usePayrollMonth';
import React, { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  Avatar,
  Btn,
  Card,
  Divider,
  Field,
  FieldLabel,
  GridRow,
  IconBtn,
  Inline,
  Overline,
  PageSubtitle,
  PageTitle,
  Pill,
  Segmented,
  Spinner,
  Stack,
  Toggle,
  ToggleRow,
} from '../components/ui';
import { EMPTY, HoursFormat, formatHours, useHoursFormat } from '../format';
import {
  FullReportCode,
  FullReportDay,
  FullReportEmployee,
  FullReportResponse,
  getFullReport,
  getFullReportExcel,
  getFullReportPdf,
} from '../api/fullReport';

const Layout = styled.div`
  display: flex;
  align-items: stretch;
  gap: 24px;

  @media screen and (max-width: 1400px) {
    flex-direction: column;
  }
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;

  .search {
    flex: 1 1 220px;
    min-width: 200px;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 40px;
    padding: 0 14px;
    border: 1px solid var(--border-2);
    border-radius: 12px;
    background: #fff;
    color: var(--shy-grey-300);
    font-size: 13px;
    font-weight: 300;
  }
`;

const BlockHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 22px 24px;
  background: var(--shy-green-light);
  border-bottom: 1px solid var(--border-1);
  flex-wrap: wrap;

  .name {
    font-size: 16px;
    font-weight: 600;
  }

  .meta {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .month {
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .block {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .venue {
    font-size: 14px;
    font-weight: 600;
  }
`;

const ReportRow = styled(GridRow)`
  column-gap: 18px;
  padding: 9px 24px;
  font-size: 12px;
`;

/**
 * L'entete doit poser ses colonnes comme les lignes de donnees : la grille de base
 * espace de 12 px, les lignes du rapport de 18, et sur onze colonnes l'ecart
 * s'accumulait jusqu'a soixante pixels a droite. La colonne des pointages finissait
 * franchement a cote de son titre.
 */
const HeaderRow = styled(GridRow)`
  column-gap: 18px;
  padding: 10px 24px;
`;

const TotalsRow = styled(GridRow)`
  column-gap: 18px;
  padding: 11px 24px;
  font-size: 12px;
  font-weight: 600;
  background: var(--shy-green-light);
  border-bottom: 1px solid var(--border-1);
`;

const TotalsGrid = styled.div<{ columns: number }>`
  display: grid;
  /* Autant de colonnes que de blocs : la quatrieme, jamais remplie, laissait voir le
     fond gris de la grille a droite de la synthese. */
  grid-template-columns: ${({ columns }) => `repeat(${columns}, 1fr)`};
  gap: 1px;
  background: var(--border-1);
  border-top: 1px solid var(--border-1);

  @media screen and (max-width: 1100px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const TotalsCell = styled.div`
  background: #fff;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;

  .item {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .label {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .value {
    font-size: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .item:first-child .value {
    font-size: 20px;
  }
`;

const AbsenceSection = styled.div`
  padding: 22px 24px;
  border-top: 1px solid var(--border-1);
  display: flex;
  flex-direction: column;
  gap: 14px;

  .title {
    font-size: 15px;
    font-weight: 600;
  }

  .tiles {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .tile {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 18px;
    border-radius: 12px;
    background: var(--shy-grey-50);
    min-width: 220px;
  }

  .tile .label {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .tile .value {
    font-size: 18px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
`;

const MonthGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
`;

const MonthTile = styled.button<{ active?: boolean; disabled?: boolean }>`
  text-align: center;
  padding: 11px 0;
  border: none;
  border-radius: 10px;
  font-size: 13px;
  cursor: ${({ disabled }) => (disabled ? 'default' : 'pointer')};
  background: ${({ active }) => (active ? 'var(--accent)' : 'var(--shy-grey-50)')};
  box-shadow: ${({ active }) => (active ? '0 0 0 3px rgba(34, 239, 132, 0.22)' : 'none')};
  font-weight: ${({ active }) => (active ? 600 : 300)};
  color: ${({ active, disabled }) => (active ? 'var(--shy-grey-900)' : disabled ? 'var(--fg-3)' : 'var(--fg-1)')};

  &:hover:not(:disabled) {
    background: ${({ active }) => (active ? 'var(--accent)' : 'var(--shy-green-light)')};
  }
`;

const Chip = styled.span`
  display: flex;
  align-items: center;
  gap: 7px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--shy-green-light-2);
  color: var(--shy-green-dark);
  font-size: 11px;
  font-weight: 600;
`;

const ChipsField = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
`;

const SuggestionList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-1);
  border-radius: 12px;
  box-shadow: var(--shadow-2);
  overflow: hidden;

  .suggestion {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border: none;
    border-top: 1px solid var(--shy-grey-150);
    background: none;
    width: 100%;
    text-align: left;
    font: inherit;
    color: inherit;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
    }

    &:first-child {
      border-top: none;
      background: var(--shy-green-light);
    }
  }

  .name {
    font-size: 13px;
    font-weight: 600;
  }

  .meta {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const cell = (value: number | undefined, format: 'decimal' | 'clock' = 'decimal') =>
  value === undefined ? <span className="dim">{EMPTY}</span> : formatHours(value, format);
/** Les colonnes de majoration (jour, soir, nuit, repas) attendent un moteur : elles
 *  ne sont pas affichees plutot que de montrer des 0,00 qui ressemblent a un calcul. */
/**
 * La note ne prend plus toute la place : les colonnes de chiffres ont besoin
 * d'air pour se lire en diagonale, et les pointages d'une deuxieme ligne pour
 * dire l'amplitude et la pause.
 */
const TEMPLATE_REAL = '92px 108px 96px minmax(90px, 0.6fr) repeat(5, 74px) 150px 168px';
/** Sans la colonne des pointages, quand le rapport ne les inclut pas. */
const TEMPLATE_NO_CLOCKINGS = '92px 108px 96px minmax(120px, 0.8fr) repeat(5, 74px) 150px';

/** Le back relit une fiche par personne : on genere par paquets de 25. */
const PAGE_SIZE = 25;

/**
 * Les journees defilent dans la carte : l'entete de la personne et la ligne de
 * colonnes restent visibles, on sait donc toujours de qui et de quoi on lit les
 * chiffres, meme au milieu d'un mois de trente et une lignes.
 */
const ScrollArea = styled.div<{ scrollable?: boolean }>`
  max-height: ${({ scrollable }) => (scrollable ? '62vh' : 'none')};
  overflow-y: ${({ scrollable }) => (scrollable ? 'auto' : 'visible')};
  /*
   * Volontairement sans overscroll-behavior contain : arrive au bout du mois, le
   * defilement doit repartir sur la page, sinon on reste prisonnier du cadre.
   */

  /* A l'impression, tout doit sortir : rien ne defile sur du papier. */
  @media print {
    max-height: none;
    overflow: visible;
  }
`;

const ClockingCell = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  min-width: 0;

  .intervals {
    font-size: 11px;
    white-space: nowrap;
  }

  .detail {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
  }
`;

/** La note nomme l'absence et porte ses codes, celui de Shyfter et celui de la paie. */
const NoteCell = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--fg-2);
  min-width: 0;

  .note {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  .code {
    flex: none;
    padding: 0 5px;
    border-radius: 5px;
    background: var(--shy-grey-100);
    color: var(--fg-2);
    font-size: 10px;
    font-weight: 600;
  }

  .partner {
    background: #eaf3fb;
    color: var(--status-blue);
  }

  .anomaly {
    color: var(--status-red);
  }
`;

/**
 * Les lignes d'une journee.
 *
 * Une journee peut porter plusieurs codes de paie : la fiche les empile en
 * lignes, le rapport fait pareil, une ligne par code, avec la date rappelee une
 * seule fois. Les heures du code tombent dans la colonne de sa nature, celle
 * que la fiche lui donne : prestation, ferie, absence payee ou non.
 */
const DayRows: React.FC<{
  day: FullReportDay;
  codes: FullReportCode[];
  format: HoursFormat;
  showClockings: boolean;
}> = ({ day, codes, format, showClockings }) => {
  const { t } = useTranslation();
  const template = showClockings ? TEMPLATE_REAL : TEMPLATE_NO_CLOCKINGS;
  const value = (amount: number) => (amount === 0 ? <span className="dim">{EMPTY}</span> : formatHours(amount, format));
  const weekday = moment().isoWeekday(day.weekday).format('dddd');
  const date = moment(day.date).format('DD/MM/YYYY');

  if (day.empty) {
    return (
      <ReportRow template={template} tone="muted" style={{ color: 'var(--fg-2)' }}>
        <div style={{ fontWeight: 600 }}>{weekday}</div>
        <div>{date}</div>
        <div />
        <div style={{ fontSize: 11 }}>{day.notes[0]?.label ?? t('payroll.full-report.rest-day')}</div>
        {Array.from({ length: showClockings ? 7 : 6 }, (_, index) => (
          <div key={index} />
        ))}
      </ReportRow>
    );
  }

  const entries = codes
    .filter((code) => (day.values[code.code] ?? 0) !== 0)
    .map((code) => ({ code, hours: day.values[code.code] }));

  /** Aucun code envoye en paie : la journee garde sa ligne de contexte. */
  const rows = entries.length > 0 ? entries : [{ code: null as FullReportCode | null, hours: 0 }];

  return (
    <>
      {rows.map((entry, index) => {
        const code = entry.code;
        const first = index === 0;
        // Le ferie est dit par la fiche, pas devine en comparant des heures.
        const holiday = code !== null && day.holidayCodes.includes(code.code);
        const isAbsence = code?.origin === 'absence' && !holiday;
        const unpaid = isAbsence && code?.paid === false;
        const unclassified = isAbsence && code?.paid === null;

        return (
          <ReportRow
            key={`${day.date}-${code?.code ?? 'context'}`}
            template={template}
            tone={day.missingClocking && first ? 'danger' : isAbsence || holiday ? 'warning' : undefined}
          >
            <div style={{ fontWeight: 600 }}>{first ? weekday : ''}</div>
            <div style={first ? undefined : { color: 'var(--fg-3)' }}>{first ? date : ''}</div>
            <div>
              {code && (
                <Tooltip
                  title={`${code.label} · ${t(`payroll.full-report.origin.${code.origin}`)}${
                    code.shortcode ? ` · ${t('payroll.full-report.shortcut', { code: code.shortcode })}` : ''
                  }`}
                >
                  <Pill tone={ORIGIN_TONES[code.origin]}>{code.shortcode || code.code}</Pill>
                </Tooltip>
              )}
            </div>
            <NoteCell style={{ color: day.missingClocking && first ? 'var(--status-red)' : undefined }}>
              {day.missingClocking && first && (
                <span className="anomaly">
                  <FontAwesomeIcon icon={faTriangleExclamation} style={{ fontSize: 10, marginRight: 5 }} />
                  {t('payroll.full-report.missing-clocking')}
                </span>
              )}
              {code ? (
                <span className="note">
                  {code.label}
                  <span className="code">{code.code}</span>
                </span>
              ) : (
                day.notes.map((note) => (
                  <span className="note" key={`${note.label}-${note.code}`}>
                    {note.label}
                    {note.code && <span className="code">{note.code}</span>}
                  </span>
                ))
              )}
            </NoteCell>
            <div className="right">{first ? value(day.contract) : ''}</div>
            <div className="right" style={{ fontWeight: 600 }}>
              {code && code.origin !== 'absence' ? value(entry.hours) : first && !code ? value(day.hours) : ''}
            </div>
            <div className="right">{holiday ? value(entry.hours) : ''}</div>
            <div className="right">{isAbsence && !unpaid && !unclassified ? value(entry.hours) : ''}</div>
            <div className="right">{unpaid || unclassified ? value(entry.hours) : ''}</div>
            <ClockingCell>
              {first && (
                <>
                  <span className="intervals" style={{ fontWeight: 600 }}>
                    {value(day.planned)}
                  </span>
                  {day.shifts && <span className="detail">{day.shifts}</span>}
                </>
              )}
            </ClockingCell>
            {showClockings && (
              <ClockingCell>
                {first && day.clockings.length > 0 ? (
                  <>
                    {day.clockings.map((segment, index) => (
                      <span className="intervals" key={`${segment}-${index}`}>
                        {segment}
                      </span>
                    ))}
                    <span className="detail">
                      {formatHours(day.clockedGross, format)} {t('payroll.full-report.detail.badged')}
                      {day.clockedBreak > 0 &&
                        ` · ${formatHours(day.clockedBreak, format)} ${t('payroll.full-report.detail.unpaid-break')}`}
                      {day.clockedPaidBreak > 0 &&
                        ` · ${formatHours(day.clockedPaidBreak, format)} ${t('payroll.full-report.detail.paid-break')}`}
                      {` · ${formatHours(day.clocked, format)} ${t('payroll.full-report.detail.withheld')}`}
                    </span>
                  </>
                ) : first ? (
                  <span className="dim">{EMPTY}</span>
                ) : null}
              </ClockingCell>
            )}
          </ReportRow>
        );
      })}
    </>
  );
};

/** L'origine du code, comme la fiche la classe. */
const ORIGIN_TONES: Record<FullReportCode['origin'], 'info' | 'warning' | 'purple'> = {
  work: 'info',
  absence: 'warning',
  interpreted: 'purple',
};

/** Un rapport par personne : entete, jours, totaux de semaine, totaux, absences. */
const EmployeeReport: React.FC<{
  report: FullReportEmployee;
  format: HoursFormat;
  venue?: string;
  functionName?: string;
  picture?: string;
  /**
   * Un seul rapport a l'ecran : ses journees defilent dans la carte, l'entete
   * reste en vue. A plusieurs, la page defile normalement, sinon on passe son
   * temps a entrer et sortir de cadres qui defilent.
   */
  scrollable: boolean;
  showAbsences: boolean;
  showClockings: boolean;
}> = ({ report, format, venue, functionName, picture, scrollable, showAbsences, showClockings }) => {
  const { t } = useTranslation();
  const totals = report.totals;
  const template = showClockings ? TEMPLATE_REAL : TEMPLATE_NO_CLOCKINGS;
  // La balance dit d'ou elle vient : le compteur au jour, le compteur a une date, ou
  // la fiche de prestations. Un gestionnaire de paie doit pouvoir la rapprocher de
  // l'onglet Compteurs sans deviner.
  const balance =
    totals.balanceSource === 'counter_month'
      ? {
          label: t('payroll.full-report.totals.balance-counter-month'),
          hint: t('payroll.full-report.tooltips.balance-counter-month'),
        }
      : totals.balanceSource === 'counter_week'
      ? {
          label: t('payroll.full-report.totals.balance-counter-week', {
            date: moment(totals.balanceDate).format('DD/MM/YYYY'),
          }),
          hint: t('payroll.full-report.tooltips.balance-counter-week'),
        }
      : { label: t('payroll.full-report.totals.balance'), hint: t('payroll.full-report.tooltips.balance') };
  const blocks: { label: string; value: string; tone?: 'danger'; hint?: string }[][] = [
    [
      { label: t('payroll.full-report.totals.worked'), value: formatHours(totals.hours, format) },
      { label: t('payroll.full-report.totals.declared'), value: formatHours(totals.declared, format) },
      { label: t('payroll.full-report.totals.contract'), value: formatHours(totals.contract, format) },
      {
        label: balance.label,
        hint: balance.hint,
        value: formatHours(totals.balance, format),
        tone: totals.balance < 0 ? 'danger' : undefined,
      },
      // Au mois, le cumul du compteur a la fin du mois, tel que la fiche l'affiche.
      ...(totals.balanceSource === 'counter_month' && report.counter?.cumulative
        ? [
            {
              label: t('payroll.full-report.totals.balance-counter-week', {
                date: moment(report.counter.cumulative.date).format('DD/MM/YYYY'),
              }),
              hint: t('payroll.full-report.tooltips.balance-counter-week'),
              value: formatHours(report.counter.cumulative.hours, format),
            },
          ]
        : []),
    ],
    [
      { label: t('payroll.full-report.totals.holidays-worked'), value: formatHours(totals.holidaysWorked, format) },
      { label: t('payroll.full-report.totals.recup'), value: formatHours(totals.recup, format) },
      { label: t('payroll.full-report.totals.paid-absences'), value: formatHours(totals.paidAbsence, format) },
      { label: t('payroll.full-report.totals.unpaid-absences'), value: formatHours(totals.unpaidAbsence, format) },
      { label: t('payroll.full-report.totals.paid'), value: formatHours(totals.paid, format) },
    ],
    [
      { label: t('payroll.full-report.totals.planned'), value: formatHours(totals.planned, format) },
      { label: t('payroll.full-report.totals.clocked'), value: formatHours(totals.clocked, format) },
      { label: t('payroll.full-report.totals.holidays'), value: formatHours(totals.holidays, format) },
      { label: t('payroll.full-report.totals.unpaid-breaks'), value: formatHours(totals.clockedBreak, format) },
      { label: t('payroll.full-report.totals.paid-breaks'), value: formatHours(totals.clockedPaidBreak, format) },
      ...(totals.unclassifiedAbsence > 0
        ? [
            {
              label: t('payroll.full-report.totals.unclassified-absences'),
              value: formatHours(totals.unclassifiedAbsence, format),
            },
          ]
        : []),
    ],
  ];

  return (
    <Card>
      <BlockHeader>
        <Inline gap={14}>
          <PersonAvatar name={report.name} picture={picture} size={40} />
          <Stack gap={2}>
            <span className="name">{report.name}</span>
            <span className="meta">
              {[
                functionName,
                venue,
                t('payroll.full-report.contract-over-period', { hours: formatHours(totals.contract, format) }),
                report.counter?.daysToWork != null
                  ? t('payroll.full-report.days-to-work', { days: report.counter.daysToWork })
                  : null,
                t('payroll.full-report.worked-days', { days: totals.workedDays }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </Stack>
        </Inline>
        <Inline gap={10}>
          <Pill tone={report.base === 'clocking' ? 'purple' : 'info'}>
            {report.base === 'clocking'
              ? t('payroll.full-report.base-clocking')
              : t('payroll.full-report.base-schedule')}
          </Pill>
          {report.validated ? (
            <Pill tone="success">
              <FontAwesomeIcon icon={faCircleCheck} style={{ fontSize: 10 }} />
              {report.validatedBy
                ? t('payroll.full-report.validated-by', { name: report.validatedBy })
                : t('payroll.full-report.validated')}
            </Pill>
          ) : (
            <Pill tone="warning">{t('payroll.full-report.not-validated')}</Pill>
          )}
        </Inline>
      </BlockHeader>

      <div>
        <HeaderRow template={template} head style={{ position: 'relative', zIndex: 1 }}>
          <div>{t('payroll.full-report.headers.day')}</div>
          <div>{t('payroll.full-report.headers.date')}</div>
          <Tooltip title={t('payroll.full-report.tooltips.code')}>
            <div>{t('payroll.full-report.headers.code')}</div>
          </Tooltip>
          <div>{t('payroll.full-report.headers.notes')}</div>
          <Tooltip title={t('payroll.full-report.tooltips.contract')}>
            <div className="right">{t('payroll.full-report.headers.contract')}</div>
          </Tooltip>
          <Tooltip title={t('payroll.full-report.tooltips.hours')}>
            <div className="right">{t('payroll.full-report.headers.hours')}</div>
          </Tooltip>
          <div className="right">{t('payroll.full-report.headers.holidays')}</div>
          <div className="right">{t('payroll.full-report.headers.paid-absence')}</div>
          <Tooltip title={t('payroll.full-report.tooltips.unpaid-absence')}>
            <div className="right">{t('payroll.full-report.headers.unpaid-absence')}</div>
          </Tooltip>
          <Tooltip title={t('payroll.full-report.tooltips.planned')}>
            <div className="right">{t('payroll.full-report.headers.planned')}</div>
          </Tooltip>
          {showClockings && (
            <Tooltip title={t('payroll.full-report.tooltips.clockings')}>
              <div className="right">{t('payroll.full-report.headers.clockings')}</div>
            </Tooltip>
          )}
        </HeaderRow>

        <ScrollArea scrollable={scrollable}>
          {report.weeks.map((week) => (
            <React.Fragment key={`${week.year}-${week.week}`}>
              {week.days.map((day) => (
                <DayRows key={day.date} day={day} codes={report.codes} format={format} showClockings={showClockings} />
              ))}
              <TotalsRow template={template}>
                <div style={{ gridColumn: 'span 4' }}>{t('payroll.full-report.week-total', { week: week.week })}</div>
                <div className="right">{formatHours(week.totals.contract, format)}</div>
                <div className="right">{formatHours(week.totals.hours, format)}</div>
                <div className="right">{formatHours(week.totals.holidays, format)}</div>
                <div className="right">{formatHours(week.totals.paidAbsence, format)}</div>
                <div className="right">
                  {formatHours(week.totals.unpaidAbsence + week.totals.unclassifiedAbsence, format)}
                </div>
                <div className="right">{formatHours(week.totals.planned, format)}</div>
                {showClockings && (
                  <div className="right" style={{ fontSize: 11, fontWeight: 400, color: 'var(--fg-2)' }}>
                    {formatHours(week.totals.clocked, format)} {t('payroll.full-report.detail.withheld')}
                    {week.totals.clockedBreak > 0 &&
                      ` · ${formatHours(week.totals.clockedBreak, format)} ${t(
                        'payroll.full-report.detail.unpaid-break',
                      )}`}
                    {week.totals.clockedPaidBreak > 0 &&
                      ` · ${formatHours(week.totals.clockedPaidBreak, format)} ${t(
                        'payroll.full-report.detail.paid-break',
                      )}`}
                  </div>
                )}
              </TotalsRow>
            </React.Fragment>
          ))}
        </ScrollArea>
      </div>

      <TotalsGrid columns={blocks.length}>
        {blocks.map((column, index) => (
          <TotalsCell key={index}>
            {column.map((item) => (
              <div className="item" key={item.label}>
                {item.hint ? (
                  <Tooltip title={item.hint}>
                    <span className="label" style={{ cursor: 'help' }}>
                      {item.label}
                    </span>
                  </Tooltip>
                ) : (
                  <span className="label">{item.label}</span>
                )}
                <span className="value" style={item.tone === 'danger' ? { color: 'var(--status-red)' } : undefined}>
                  {item.value}
                </span>
              </div>
            ))}
          </TotalsCell>
        ))}
      </TotalsGrid>

      {showAbsences && report.absences.length > 0 && (
        <AbsenceSection>
          <span className="title">{t('payroll.full-report.absence-report')}</span>
          <div className="tiles">
            {report.absences.map((absence) => (
              <div className="tile" key={absence.code}>
                <span className="label">
                  {absence.label}
                  {absence.paid === null
                    ? ` · ${t('payroll.full-report.absence-unclassified')}`
                    : absence.paid
                    ? ''
                    : ` · ${t('payroll.full-report.absence-unpaid')}`}
                  {absence.recup ? ` · ${t('payroll.full-report.absence-recup')}` : ''}
                </span>
                <span className="value">{formatHours(absence.hours, format)}</span>
              </div>
            ))}
          </div>
        </AbsenceSection>
      )}
    </Card>
  );
};

/** La photo quand elle existe, les initiales sinon. */
const PersonAvatar: React.FC<{ name: string; picture?: string; size?: number }> = ({ name, picture, size = 32 }) =>
  picture ? (
    <Avatar size={size} style={{ padding: 0, overflow: 'hidden' }}>
      <img src={picture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </Avatar>
  ) : (
    <Avatar size={size}>{initialsOf(name)}</Avatar>
  );

const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

type ReportState = 'setup' | 'generating' | 'ready';

const FullReportScreen: React.FC = () => {
  const {
    state: { activeDepartmentId, activeDepartment, users },
  } = useContext(AppContext);

  const { t } = useTranslation();
  const [state, setState] = useState<ReportState>('setup');
  const [format, setFormat] = useHoursFormat();
  const [month, setMonth] = usePayrollMonth(() => moment().format('YYYY-MM'));
  const [year, setYear] = useState(() => moment().year());
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [includeAbsences, setIncludeAbsences] = useState(true);
  const [includeClockings, setIncludeClockings] = useState(true);
  const [data, setData] = useState<FullReportResponse | null>(null);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  const departmentUsers = useMemo(
    () =>
      users.filter((user) => !!user.recordId).sort((a, b) => (a.displayName ?? '').localeCompare(b.displayName ?? '')),
    [users],
  );

  const suggestions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return departmentUsers
      .filter((user) => !selected.includes(user.recordId!))
      .filter((user) => (term ? (user.displayName ?? '').toLowerCase().includes(term) : true))
      .slice(0, 8);
  }, [departmentUsers, selected, search]);

  const pageCount = Math.max(1, Math.ceil(selected.length / PAGE_SIZE));

  /**
   * On peut selectionner tout l'etablissement, mais les rapports sortent par
   * paquets de 25 : chaque page relit une fiche par personne, et une page de
   * cinquante blocs serait illisible autant que lente.
   */
  const generate = (pageIndex = 0) => {
    if (selected.length === 0) return;

    setState('generating');
    setError(null);
    setPage(pageIndex);
    getFullReport({ month, recordIds: selected.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE) })
      .then((response) => {
        setData(response);
        setState('ready');
      })
      .catch(() => {
        setError(t('payroll.full-report.error-generate'));
        setState('setup');
      });
  };

  /** Les personnes de la page affichee : l'export doit rendre ce qu'on lit. */
  const pageRecordIds = () => selected.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  /**
   * Le PDF s'ouvre dans une nouvelle fenetre. Le jeton d'authentification ne
   * voyage pas dans une barre d'adresse : on recupere le fichier puis on ouvre
   * l'objet local.
   */
  const onPdf = async () => {
    if (exporting) return;

    setExporting('pdf');
    try {
      const blob = await getFullReportPdf({ month, recordIds: pageRecordIds(), format });
      const opened = window.open(URL.createObjectURL(blob), '_blank');

      if (!opened) {
        setError(t('payroll.full-report.error-pdf-blocked'));
      }
    } catch (exception) {
      setError(t('payroll.full-report.error-pdf'));
    } finally {
      setExporting(null);
    }
  };

  const onExcel = async () => {
    if (exporting) return;

    setExporting('excel');
    try {
      const blob = await getFullReportExcel({ month, recordIds: pageRecordIds(), format });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${t('payroll.full-report.filename-prefix')}-${month}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (exception) {
      setError(t('payroll.full-report.error-excel'));
    } finally {
      setExporting(null);
    }
  };

  const nameOf = (recordId: number) => departmentUsers.find((user) => user.recordId === String(recordId));

  if (state !== 'ready' || !data) {
    return (
      <Layout>
        <Stack style={{ flex: 1, maxWidth: 1100 }}>
          <Stack gap={4}>
            <PageTitle>{t('payroll.full-report.title')}</PageTitle>
            <PageSubtitle>{t('payroll.full-report.subtitle')}</PageSubtitle>
          </Stack>

          {state === 'generating' ? (
            <Card padded>
              <Inline gap={14}>
                <Spinner />
                <Stack gap={2}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{t('payroll.full-report.generating')}</span>
                  <span style={{ fontSize: 11, fontWeight: 300, color: 'var(--fg-2)' }}>
                    {t('payroll.full-report.generating-detail')}
                  </span>
                </Stack>
              </Inline>
            </Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
              <Card padded style={{ padding: 28 }}>
                <Stack gap={24}>
                  <Overline>{t('payroll.full-report.period')}</Overline>
                  <Inline style={{ justifyContent: 'space-between' }}>
                    <IconBtn
                      type="button"
                      onClick={() => setYear((value) => value - 1)}
                      title={t('payroll.full-report.previous-year')}
                    >
                      <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 10, transform: 'rotate(90deg)' }} />
                    </IconBtn>
                    <span style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{year}</span>
                    <IconBtn
                      type="button"
                      onClick={() => setYear((value) => value + 1)}
                      title={t('payroll.full-report.next-year')}
                    >
                      <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 10, transform: 'rotate(-90deg)' }} />
                    </IconBtn>
                  </Inline>
                  <MonthGrid>
                    {moment.monthsShort().map((label, index) => {
                      const value = `${year}-${String(index + 1).padStart(2, '0')}`;

                      return (
                        <MonthTile key={label} type="button" active={value === month} onClick={() => setMonth(value)}>
                          {label}
                        </MonthTile>
                      );
                    })}
                  </MonthGrid>
                  <Inline
                    gap={10}
                    style={{
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-1)',
                      fontSize: 12,
                      fontWeight: 300,
                      color: 'var(--fg-2)',
                    }}
                  >
                    <FontAwesomeIcon icon={faCalendar} style={{ fontSize: 11, color: 'var(--shy-green-dark)' }} />
                    {moment(month).startOf('month').format('DD/MM/YYYY')} →{' '}
                    {moment(month).endOf('month').format('DD/MM/YYYY')}
                    <span style={{ color: 'var(--shy-grey-300)' }}>·</span>
                    {t('payroll.full-report.days', { count: moment(month).daysInMonth() })}
                  </Inline>

                  <Divider />

                  <Stack gap={16}>
                    <Overline>{t('payroll.full-report.content')}</Overline>
                    <ToggleRow style={{ fontSize: 14 }}>
                      <span>{t('payroll.full-report.include-absences')}</span>
                      <Toggle on={includeAbsences} onClick={() => setIncludeAbsences((value) => !value)} />
                    </ToggleRow>
                    <ToggleRow style={{ fontSize: 14 }}>
                      <span>{t('payroll.full-report.include-clockings')}</span>
                      <Toggle on={includeClockings} onClick={() => setIncludeClockings((value) => !value)} />
                    </ToggleRow>
                  </Stack>
                </Stack>
              </Card>

              <Card padded style={{ padding: 28 }}>
                <Stack gap={20}>
                  <Overline>{t('payroll.full-report.scope')}</Overline>
                  <Field>
                    <FieldLabel>{t('payroll.full-report.employees')}</FieldLabel>
                    <ChipsField style={{ minHeight: 40, padding: '6px 10px' }}>
                      {selected.map((recordId) => (
                        <Chip key={recordId} style={{ height: 24 }}>
                          {nameOf(Number(recordId))?.displayName ?? recordId}
                          <button
                            type="button"
                            style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}
                            onClick={() => setSelected((value) => value.filter((id) => id !== recordId))}
                          >
                            <FontAwesomeIcon icon={faXmark} style={{ fontSize: 9 }} />
                          </button>
                        </Chip>
                      ))}
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={selected.length === 0 ? t('payroll.full-report.search-employee') : ''}
                        style={{ border: 'none', outline: 'none', font: 'inherit', flex: 1, minWidth: 120 }}
                      />
                    </ChipsField>
                  </Field>

                  {suggestions.length > 0 && (
                    <SuggestionList>
                      {suggestions.map((user) => (
                        <button
                          key={user.recordId}
                          type="button"
                          className="suggestion"
                          onClick={() => {
                            setSelected((value) => [...value, user.recordId!]);
                            setSearch('');
                          }}
                        >
                          <PersonAvatar name={user.displayName ?? ''} picture={user.picture} size={26} />
                          <span className="name">{user.displayName}</span>
                        </button>
                      ))}
                    </SuggestionList>
                  )}

                  <Inline gap={10}>
                    <Btn type="button" onClick={() => setSelected(departmentUsers.map((user) => user.recordId!))}>
                      {t('payroll.full-report.whole-team', { count: departmentUsers.length })}
                    </Btn>
                    {selected.length > 0 && (
                      <Btn type="button" onClick={() => setSelected([])}>
                        {t('payroll.full-report.clear')}
                      </Btn>
                    )}
                  </Inline>

                  {error && <span style={{ fontSize: 12, color: 'var(--status-red)' }}>{error}</span>}

                  <Btn
                    type="button"
                    variant="primary"
                    big
                    style={{ width: '100%', height: 48 }}
                    onClick={() => generate(0)}
                    disabled={selected.length === 0}
                  >
                    <FontAwesomeIcon icon={faChartColumn} style={{ fontSize: 12 }} />
                    {selected.length > PAGE_SIZE
                      ? t('payroll.full-report.generate-first', { limit: PAGE_SIZE, count: selected.length })
                      : t('payroll.full-report.generate', { count: selected.length })}
                  </Btn>
                </Stack>
              </Card>
            </div>
          )}
        </Stack>
      </Layout>
    );
  }

  return (
    <Layout>
      <Stack style={{ flex: 1, minWidth: 0 }}>
        <Toolbar>
          <PageTitle style={{ flex: 'none', whiteSpace: 'nowrap' }}>{t('payroll.full-report.title')}</PageTitle>
          <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
            {moment(data.month).format('MMMM YYYY')} ·{' '}
            {t(
              data.reports.length > 1
                ? 'payroll.full-report.employees-shown-many'
                : 'payroll.full-report.employees-shown-one',
              { count: data.reports.length, selected: selected.length },
            )}{' '}
            · {activeDepartment?.company ?? ''}
          </span>
          <div style={{ flex: 1 }} />
          {pageCount > 1 && (
            <Inline gap={8}>
              <IconBtn
                type="button"
                title={t('payroll.full-report.previous-page')}
                onClick={() => generate(page - 1)}
                disabled={page === 0}
              >
                <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 10, transform: 'rotate(90deg)' }} />
              </IconBtn>
              <span style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>
                {t('payroll.full-report.page', { page: page + 1, total: pageCount })}
              </span>
              <IconBtn
                type="button"
                title={t('payroll.full-report.next-page')}
                onClick={() => generate(page + 1)}
                disabled={page + 1 >= pageCount}
              >
                <FontAwesomeIcon icon={faChevronDown} style={{ fontSize: 10, transform: 'rotate(-90deg)' }} />
              </IconBtn>
            </Inline>
          )}
          <Segmented<HoursFormat>
            value={format}
            onChange={setFormat}
            options={[
              { value: 'decimal', label: '7,60' },
              { value: 'clock', label: '7:36' },
            ]}
          />
          <Tooltip title={t('payroll.full-report.pdf-tooltip')}>
            <IconBtn type="button" onClick={onPdf} disabled={exporting !== null}>
              <FontAwesomeIcon icon={faFilePdf} spin={exporting === 'pdf'} />
            </IconBtn>
          </Tooltip>
          <Tooltip title={t('payroll.full-report.excel-tooltip')}>
            <IconBtn type="button" onClick={onExcel} disabled={exporting !== null}>
              <FontAwesomeIcon icon={faFileExcel} spin={exporting === 'excel'} />
            </IconBtn>
          </Tooltip>
          <Btn type="button" style={{ height: 40, borderRadius: 12 }} onClick={() => setState('setup')}>
            {t('payroll.full-report.modify-selection')}
          </Btn>
        </Toolbar>

        {error && (
          <Card padded>
            <span style={{ fontSize: 12, color: 'var(--status-red)' }}>{error}</span>
          </Card>
        )}

        {data.missing.length > 0 && (
          <Card padded>
            <span style={{ fontSize: 12, color: 'var(--status-red)' }}>
              {t(data.missing.length > 1 ? 'payroll.full-report.not-found-many' : 'payroll.full-report.not-found-one', {
                count: data.missing.length,
                ids: data.missing.join(', '),
              })}
            </span>
          </Card>
        )}

        {data.reports.map((report) => (
          <EmployeeReport
            key={report.recordId}
            report={report}
            format={format}
            venue={activeDepartment?.company}
            functionName={nameOf(report.recordId)?.category?.name}
            picture={nameOf(report.recordId)?.picture}
            scrollable={data.reports.length === 1}
            showAbsences={includeAbsences}
            showClockings={includeClockings}
          />
        ))}
      </Stack>
    </Layout>
  );
};

export default FullReportScreen;
