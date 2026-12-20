import { faArrowsLeftRight, faPlus, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tooltip } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Pill } from '../../components/ui';
import { SheetDayLine } from './dayLines';
import { SectionTone, SheetFormat, SheetModel, SheetRow, formatSheetHours, formatSheetValue, sumOver } from './model';

/**
 * Tableau de la fiche : la colonne des codes reste figee a gauche, les jours
 * defilent a l'horizontale. Le defilement est explicite — barre visible
 * dessous, sauts de semaine dessus — parce qu'un scroll invisible sur 31
 * colonnes ne se devine pas.
 */

const SECTION_TONES: Record<SectionTone, { background: string; color: string }> = {
  prestations: { background: '#eef3fb', color: 'var(--status-blue)' },
  interpreted: { background: '#fcedff', color: 'var(--status-purple)' },
  dayoffs: { background: '#fef4ec', color: 'var(--status-orange)' },
  sent: { background: '#e9edf3', color: '#4a5c72' },
};

const CELL_TONES: Record<string, string> = {
  added: '#e8f1ff',
  deducted: '#ffedf2',
  replaced: '#fff8e8',
};

const Card = styled.div`
  background: #fff;
  border: 1px solid var(--border-1);
  border-radius: 16px;
  overflow: hidden;
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 20px;
  border-bottom: 1px solid var(--border-1);
  flex-wrap: wrap;

  .month {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
    flex: 1;
    white-space: nowrap;
  }

  .hint {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;

    svg {
      font-size: 10px;
      margin-right: 6px;
    }
  }
`;

const WeekJump = styled.button<{ active?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  background: ${({ active }) => (active ? 'var(--shy-green-light)' : '#fff')};
  border: 1px solid ${({ active }) => (active ? 'var(--shy-green-light-2)' : 'var(--border-2)')};
  color: ${({ active }) => (active ? 'var(--shy-green-dark)' : 'var(--fg-2)')};

  &:hover {
    border-color: var(--accent);
  }
`;

const Scroller = styled.div`
  overflow-x: scroll;
  overflow-y: hidden;

  /* La barre native reste masquee : celle du bas, toujours visible, fait le
     travail et se voit sans avoir a scroller. */
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Row = styled.div<{ template: string; height?: number; background?: string }>`
  display: grid;
  width: max-content;
  min-width: 100%;
  grid-template-columns: ${({ template }) => template};
  height: ${({ height = 44 }) => height}px;
  border-bottom: 1px solid var(--shy-grey-150);
  background: ${({ background = '#fff' }) => background};

  .frozen {
    position: sticky;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 0 18px;
    background: inherit;
    border-right: 1px solid var(--border-1);
    box-shadow: 6px 0 10px -8px rgba(31, 44, 61, 0.18);
  }

  .day {
    display: flex;
    align-items: center;
    justify-content: center;
    border-right: 1px solid var(--shy-grey-150);
    font-size: 12px;
    font-weight: 300;
    font-variant-numeric: tabular-nums;
    color: var(--fg-2);
  }

  .week {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--shy-green-light);
    border-left: 1px solid var(--shy-green-light-2);
    border-right: 1px solid var(--shy-green-light-2);
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--fg-1);
  }

  /* Le total du mois reste colle a droite : c'est le chiffre qu'on cherche,
     il ne doit pas obliger a faire defiler jusqu'au bout. */
  .total {
    position: sticky;
    right: 0;
    z-index: 3;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #e8f1ff;
    border-left: 1px solid #c9dcfa;
    box-shadow: -8px 0 12px -8px rgba(31, 44, 61, 0.18);
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--fg-1);
  }

  .code {
    flex: none;
    padding: 3px 7px;
    border-radius: 6px;
    background: var(--shy-grey-100);
    font-size: 10px;
    font-weight: 600;
    color: var(--fg-2);
    font-variant-numeric: tabular-nums;
  }

  .label {
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .base-tag {
    flex: none;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--shy-green-light-2);
    color: var(--shy-green-dark);
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
`;

const HeadRow = styled(Row)`
  height: 56px;
  border-bottom: 1px solid var(--border-1);

  .day {
    flex-direction: column;
    gap: 1px;
    position: relative;
  }

  .weekday {
    font-size: 10px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .date {
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--fg-1);
  }

  .anomaly-dot {
    position: absolute;
    bottom: 7px;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--status-red);
  }

  .week {
    font-size: 13px;
    letter-spacing: 0.02em;
    color: var(--shy-green-dark);
  }

  .total {
    flex-direction: column;
    gap: 1px;
    background: #e8f1ff;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--status-blue);
  }

  .total .period {
    font-size: 9px;
    font-weight: 300;
    letter-spacing: 0;
    text-transform: none;
    color: var(--fg-2);
  }

  .frozen span {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--shy-grey-400);
  }
`;

/** Ligne de cumul, sous les sections : le total reellement transmis en paie. */
const TotalRow = styled(Row)`
  height: 48px;
  background: #f4f8ff;
  border-top: 1px solid #c9dcfa;
  border-bottom: none;

  .frozen span {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--status-blue);
  }

  .day {
    font-size: 12px;
    font-weight: 600;
    color: var(--fg-1);
  }

  .week {
    font-size: 13px;
    background: #e8f1ff;
    border-left-color: #c9dcfa;
    border-right-color: #c9dcfa;
    color: var(--fg-1);
  }

  .total.grand {
    background: #dbe9ff;
    font-size: 15px;
    color: var(--status-blue);
  }
`;

const SectionRow = styled.div<{ template: string; tone: SectionTone }>`
  display: grid;
  width: max-content;
  min-width: 100%;
  grid-template-columns: ${({ template }) => template};
  height: 34px;
  background: ${({ tone }) => SECTION_TONES[tone].background};
  border-bottom: 1px solid var(--border-1);

  .frozen {
    position: sticky;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    padding: 0 18px;
    background: inherit;
    border-right: 1px solid var(--border-1);
    box-shadow: 6px 0 10px -8px rgba(31, 44, 61, 0.18);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ tone }) => SECTION_TONES[tone].color};
  }

  /* Prolonge la colonne de total figee a travers les bandes de section, sinon
     la colonne se coupe des qu'on defile. */
  .total-spacer {
    grid-column: -2 / -1;
    position: sticky;
    right: 0;
    z-index: 2;
    background: inherit;
    border-left: 1px solid #c9dcfa;
    box-shadow: -8px 0 12px -8px rgba(31, 44, 61, 0.18);
  }
`;

const CellInput = styled.input<{ modified?: boolean; invalid?: boolean; zero?: boolean }>`
  width: 100%;
  height: 30px;
  border-radius: 8px;
  /* Une valeur modifiee a la main se lit en rouge : c'est la legende
     "Modifie manuellement" du bas de tableau. */
  border: 1px solid ${({ invalid, modified }) => (invalid || modified ? 'var(--status-red)' : 'var(--border-2)')};
  background: ${({ modified, invalid }) => (invalid ? 'var(--bg-danger-soft)' : modified ? '#fff1f0' : '#fff')};
  text-align: center;
  font-family: inherit;
  font-size: 12px;
  font-weight: ${({ invalid, modified, zero }) => (zero && !invalid && !modified ? 400 : 600)};
  font-variant-numeric: tabular-nums;
  /* Rien d'envoye ce jour-la : le 00:00 reste lisible mais s'efface. */
  color: ${({ invalid, modified, zero }) =>
    invalid || modified ? 'var(--status-red)' : zero ? 'var(--shy-grey-200, #d0d5dd)' : 'var(--fg-1)'};
  outline: none;

  &:hover,
  &:focus {
    border-color: var(--accent);
  }
`;

/**
 * Le detail d'une case planifiee ou pointee, au survol : chaque shift ou
 * pointage avec son calcul ecrit en clair — debut -> fin et sa duree, moins la
 * pause non payee, la pause payee comptee, egale les heures prestees
 * (19:00 -> 01:00 = 06:00, - 01:00 non payee, = 05:00). Sans pause, une seule
 * ligne : les heures prestees.
 */
const DayDetail: React.FC<{ lines: SheetDayLine[]; format: SheetFormat }> = ({ lines, format }) => {
  const { t } = useTranslation();
  const row = (label: string, value: number, style?: React.CSSProperties) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 24,
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      <span>{label}</span>
      <span>{formatSheetHours(value, format)}</span>
    </div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {lines.map((line, index) => {
        const breakdown = line.pauseUnpaid > 0 || line.pausePaid > 0;
        return (
          <div key={`${line.start}-${index}`}>
            {row(
              `${line.start} → ${line.end}`,
              breakdown ? line.span : line.hours,
              breakdown ? undefined : { fontWeight: 600 },
            )}
            {line.pauseUnpaid > 0 &&
              row(`− ${t('payroll.sheet.detail.unpaid-break')}`, line.pauseUnpaid / 60, { opacity: 0.75 })}
            {line.pausePaid > 0 &&
              row(t('payroll.sheet.detail.paid-break-counted'), line.pausePaid / 60, { opacity: 0.75 })}
            {breakdown &&
              row(`= ${t('payroll.sheet.detail.worked')}`, line.hours, {
                fontWeight: 600,
                marginTop: 2,
                paddingTop: 2,
                borderTop: '1px solid rgba(255,255,255,0.25)',
              })}
          </div>
        );
      })}
    </div>
  );
};

/** Barre de defilement maison : visible en permanence, et on peut la tirer. */
const ScrollBar = styled.div`
  display: flex;
  align-items: center;
  background: #fff;
  border-top: 1px solid var(--shy-grey-150);

  .caption {
    width: 236px;
    flex: none;
    padding: 12px 18px 14px;
    border-right: 1px solid var(--border-1);
    box-sizing: border-box;
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track {
    flex: 1;
    min-width: 0;
    margin: 12px 20px 14px;
    height: 12px;
    border-radius: 999px;
    background: var(--shy-grey-100);
    position: relative;
    cursor: pointer;
  }

  .thumb {
    position: absolute;
    top: 0;
    height: 12px;
    border-radius: 999px;
    background: var(--shy-grey-300);
    cursor: grab;

    &:hover {
      background: var(--fg-2);
    }
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 18px;
  border-top: 1px solid var(--border-1);
  flex-wrap: wrap;

  .note {
    font-size: 11px;
    font-weight: 300;
    color: var(--fg-2);
    flex: 1;
  }

  .legend {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
`;

const AddCode = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 13px;
  border-radius: 999px;
  border: 1px solid var(--border-2);
  background: #fff;
  font-size: 12px;
  font-weight: 600;
  color: var(--shy-green-dark);
  cursor: pointer;

  &:hover {
    border-color: var(--accent);
  }
`;

interface Props {
  model: SheetModel;
  format: SheetFormat;
  /** Incremente a chaque chargement : remonte les champs de saisie. */
  revision: number;
  invalidCells: string[];
  readOnly?: boolean;
  onCellChange: (code: string, date: string, raw: string) => void;
  onAddCode: () => void;
}

const cellKey = (code: string, date: string) => `${code}-${date}`;

const SheetGrid: React.FC<Props> = ({ model, format, revision, invalidCells, readOnly, onCellChange, onAddCode }) => {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ width: 120, left: 0 });
  const [activeWeek, setActiveWeek] = useState(0);
  const template = model.columns.join(' ');

  /** Le pouce reflete la portion visible : sa taille dit combien il reste. */
  const syncThumb = useCallback(() => {
    const element = scroller.current;
    const rail = track.current;
    if (!element || !rail) return;
    const ratio = element.clientWidth / Math.max(element.scrollWidth, 1);
    const width = Math.max(48, rail.clientWidth * Math.min(1, ratio));
    const maxScroll = Math.max(element.scrollWidth - element.clientWidth, 1);
    const left = (element.scrollLeft / maxScroll) * (rail.clientWidth - width);
    setThumb({ width, left: Math.max(0, left) });
  }, []);

  useEffect(() => {
    syncThumb();
    const element = scroller.current;
    if (!element) return;
    element.addEventListener('scroll', syncThumb);
    window.addEventListener('resize', syncThumb);
    return () => {
      element.removeEventListener('scroll', syncThumb);
      window.removeEventListener('resize', syncThumb);
    };
  }, [syncThumb, model.columns.length]);

  const scrollToRatio = (ratio: number) => {
    const element = scroller.current;
    if (!element) return;
    const maxScroll = element.scrollWidth - element.clientWidth;
    element.scrollTo({ left: maxScroll * Math.min(1, Math.max(0, ratio)), behavior: 'auto' });
  };

  const onTrackClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rail = track.current;
    if (!rail) return;
    const bounds = rail.getBoundingClientRect();
    scrollToRatio((event.clientX - bounds.left - thumb.width / 2) / (bounds.width - thumb.width));
  };

  const onThumbDown = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const rail = track.current;
    if (!rail) return;
    const bounds = rail.getBoundingClientRect();
    const offset = event.clientX - (bounds.left + thumb.left);

    const onMove = (move: MouseEvent) => {
      scrollToRatio((move.clientX - bounds.left - offset) / (bounds.width - thumb.width));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  /** Saut de semaine : on amene la premiere colonne de la semaine au bord. */
  const goToWeek = (index: number) => {
    const element = scroller.current;
    const week = model.weeks[index];
    if (!element || !week) return;
    const firstDay = model.days.findIndex((day) => day.date === week.dates[0]);
    if (firstDay === -1) return;
    const dayColumns = model.days.slice(0, firstDay).length;
    const weekColumns = model.weeks.filter((_, position) => position < index).length;
    element.scrollTo({ left: dayColumns * 76 + weekColumns * 66, behavior: 'smooth' });
    setActiveWeek(index);
  };

  const monthDates = model.days.map((day) => day.date);

  const renderValueRow = (row: SheetRow) => {
    return (
      <Row
        key={row.key}
        template={template}
        /* La base de calcul se lit au fond de la ligne, pas seulement au libelle. */
        /* Les lignes envoyees en paie restent blanches : leurs champs de saisie
           les distinguent deja, une teinte de plus surchargeait la grille. */
        background={row.base ? 'var(--shy-green-light)' : '#fff'}
      >
        <div className="frozen">
          <span className="code">{row.code}</span>
          {/* Le libelle coupe par la colonne se lit en entier au survol. */}
          <Tooltip placement="right" title={`${row.code} · ${row.label}`}>
            <span
              className="label"
              style={{
                fontWeight: row.emphasis || row.base ? 600 : 300,
                color: row.dimmed ? 'var(--fg-3)' : row.emphasis || row.base ? 'var(--fg-1)' : 'var(--fg-2)',
              }}
            >
              {row.label}
              {row.unit === 'quantity' ? ` (${t('HR.RULES_V2.ALLOWANCE.UNIT')})` : ''}
            </span>
          </Tooltip>
          {row.base && <span className="base-tag">base</span>}
        </div>

        {model.days.map((day, index) => {
          const week = model.weeks.find((element) => element.dates[element.dates.length - 1] === day.date);
          const value = row.values[day.date];
          const tone = row.tones?.[day.date];
          const key = cellKey(row.code, day.date);
          const lines = row.lines?.[day.date];
          // planifie sans pointage : un avertissement pastel dans la case vide du pointe
          const missingClocking = row.key === 'clocked' && day.missingClocking && value === undefined;

          return (
            <React.Fragment key={`${row.key}-${day.date}`}>
              <div
                className="day"
                style={{
                  background: tone ? CELL_TONES[tone] : day.weekend ? 'var(--shy-grey-50)' : undefined,
                  padding: row.editable ? '0 7px' : undefined,
                  color: row.dimmed ? 'var(--fg-3)' : undefined,
                }}
              >
                {row.editable && !readOnly ? (
                  <CellInput
                    /* Le champ est libre pendant la saisie ; la cle le remonte
                       quand le format ou la fiche changent. */
                    key={`${row.key}-${day.date}-${format}-${revision}`}
                    defaultValue={formatSheetValue(value ?? 0, format, row.unit)}
                    modified={row.modified?.[day.date]}
                    invalid={invalidCells.includes(key)}
                    zero={(value ?? 0) === 0}
                    maxLength={6}
                    onChange={(event) => onCellChange(row.code, day.date, event.target.value)}
                    /* A la sortie du champ, on rend la valeur retenue : "8"
                       devient 08:00, et un champ vide reaffiche l'origine. */
                    onBlur={(event) => {
                      event.target.value = formatSheetValue(row.values[day.date] ?? 0, format, row.unit);
                    }}
                    aria-label={`${row.label} ${day.dayLabel}`}
                  />
                ) : missingClocking ? (
                  <Tooltip title={t('payroll.sheet.anomaly-missing-clocking')}>
                    <span style={{ color: 'var(--status-red)', opacity: 0.45, cursor: 'default' }}>
                      <FontAwesomeIcon icon={faTriangleExclamation} />
                    </span>
                  </Tooltip>
                ) : lines ? (
                  <Tooltip title={<DayDetail lines={lines} format={format} />} overlayStyle={{ maxWidth: 'none' }}>
                    <span style={{ cursor: 'default' }}>
                      {value === undefined ? '·' : formatSheetValue(value, format, row.unit)}
                    </span>
                  </Tooltip>
                ) : value === undefined ? (
                  <span style={{ color: 'var(--fg-3)' }}>·</span>
                ) : (
                  formatSheetValue(value, format, row.unit)
                )}
              </div>
              {week && (
                <div className="week">{formatSheetValue(sumOver(row.values, week.dates), format, row.unit)}</div>
              )}
              {index === model.days.length - 1 && (
                <div className="total">{formatSheetValue(sumOver(row.values, monthDates), format, row.unit)}</div>
              )}
            </React.Fragment>
          );
        })}
      </Row>
    );
  };

  return (
    <Card>
      <Head>
        <span className="month">
          {model.monthLabel} · {model.days.length} jours
        </span>
        <span className="hint">
          <FontAwesomeIcon icon={faArrowsLeftRight} />
          {t('payroll.sheet.scroll-hint')}
        </span>
        <div style={{ display: 'flex', gap: 5 }}>
          {model.weeks.map((week, index) => (
            <WeekJump key={week.label} type="button" active={index === activeWeek} onClick={() => goToWeek(index)}>
              {week.label}
            </WeekJump>
          ))}
        </div>
      </Head>

      <Scroller ref={scroller}>
        <HeadRow template={template}>
          <div className="frozen">
            <span>{t('payroll.sheet.codes-column')}</span>
          </div>
          {model.days.map((day, index) => {
            const week = model.weeks.find((element) => element.dates[element.dates.length - 1] === day.date);
            return (
              <React.Fragment key={`head-${day.date}`}>
                <div className="day" style={{ background: day.weekend ? 'var(--shy-grey-50)' : undefined }}>
                  <span className="weekday">{day.weekdayLabel}</span>
                  <span className="date" style={{ color: day.weekend ? 'var(--fg-2)' : undefined }}>
                    {day.dayLabel}
                  </span>
                  {day.anomaly && <span className="anomaly-dot" title={day.anomaly} />}
                </div>
                {week && <div className="week">{week.label}</div>}
                {index === model.days.length - 1 && (
                  <div className="total">
                    {t('payroll.sheet.total')}
                    <span className="period">{model.monthLabel}</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </HeadRow>

        {model.sections.map((section) => (
          <React.Fragment key={section.key}>
            <SectionRow template={template} tone={section.tone}>
              <div className="frozen">{section.label}</div>
              <div className="total-spacer" />
            </SectionRow>
            {section.rows.map(renderValueRow)}
          </React.Fragment>
        ))}

        {/* Cumul de tout ce qui part en paie : par jour, par semaine, et le
            total du mois dans le coin, qui est le chiffre transmis. */}
        <TotalRow template={template}>
          <div className="frozen">
            <span>{t('payroll.sheet.total')}</span>
          </div>
          {model.days.map((day, index) => {
            const week = model.weeks.find((element) => element.dates[element.dates.length - 1] === day.date);
            const value = model.sentByDate[day.date];

            return (
              <React.Fragment key={`total-${day.date}`}>
                <div className="day">
                  {value === undefined ? (
                    <span style={{ color: 'var(--fg-3)' }}>·</span>
                  ) : (
                    formatSheetHours(value, format)
                  )}
                </div>
                {week && <div className="week">{formatSheetHours(sumOver(model.sentByDate, week.dates), format)}</div>}
                {index === model.days.length - 1 && (
                  <div className="total grand">{formatSheetHours(sumOver(model.sentByDate, monthDates), format)}</div>
                )}
              </React.Fragment>
            );
          })}
        </TotalRow>
      </Scroller>

      <ScrollBar>
        <span className="caption">{t('payroll.sheet.drag-hint', { month: model.monthLabel.split(' ')[0] })}</span>
        <div className="track" ref={track} onMouseDown={onTrackClick}>
          <div className="thumb" style={{ width: thumb.width, left: thumb.left }} onMouseDown={onThumbDown} />
        </div>
      </ScrollBar>

      <Footer>
        {!readOnly && (
          <AddCode type="button" onClick={onAddCode}>
            <FontAwesomeIcon icon={faPlus} style={{ fontSize: 10 }} />
            {t('payroll.sheet.add-code')}
          </AddCode>
        )}
        <span className="note">
          {readOnly ? t('payroll.sheet.closed-readonly') : t('payroll.sheet.sent-only-editable')}
        </span>
        <div className="legend">
          <Pill style={{ background: CELL_TONES.added, color: 'var(--status-blue)' }}>
            {t('payroll.sheet.legend-added')}
          </Pill>
          <Pill style={{ background: CELL_TONES.deducted, color: 'var(--status-pink)' }}>
            {t('payroll.sheet.legend-deducted')}
          </Pill>
          <Pill style={{ background: CELL_TONES.replaced, color: 'var(--status-orange)' }}>
            {t('payroll.sheet.legend-replaced')}
          </Pill>
          <Pill style={{ background: '#fff1f0', color: 'var(--status-red)' }}>{t('payroll.sheet.legend-manual')}</Pill>
        </div>
      </Footer>
    </Card>
  );
};

export default SheetGrid;
