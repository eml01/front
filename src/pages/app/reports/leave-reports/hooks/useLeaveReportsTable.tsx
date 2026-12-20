import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { Avatar, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AllAbsenceStats, Dayoff, OfficialAbsence } from '../types';

const splitTitleIntoTwoLines = (
  title: string,
): {
  text: string;
  longestLineLength: number;
  longestWordLength: number;
} => {
  const trimmed = (title ?? '').trim();
  if (!trimmed) {
    return { text: '', longestLineLength: 0, longestWordLength: 0 };
  }

  const longestWordLength = Math.max(...trimmed.split(/\s+/).map((w) => w.length));

  // Prefer splitting on a space closest to the middle.
  const candidates: number[] = [];
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === ' ') {
      candidates.push(i);
    }
  }

  if (!candidates.length) {
    return { text: trimmed, longestLineLength: trimmed.length, longestWordLength };
  }

  const mid = Math.floor(trimmed.length / 2);
  let best = candidates[0];
  let bestDist = Math.abs(best - mid);
  for (const idx of candidates) {
    const dist = Math.abs(idx - mid);
    if (dist < bestDist) {
      best = idx;
      bestDist = dist;
    }
  }

  const line1 = trimmed.slice(0, best).trim();
  const line2 = trimmed.slice(best + 1).trim();
  const longestLineLength = Math.max(line1.length, line2.length);

  return {
    text: `${line1}\n${line2}`,
    longestLineLength,
    longestWordLength,
  };
};

const getTitleWidth = (longestLineLength: number, longestWordLength: number): number => {
  // Heuristic: ~8px per char + padding. Clamped.
  // Use longest word too since we don't break words (keep-all).
  const effectiveChars = Math.max(longestLineLength, longestWordLength);
  return Math.max(80, Math.min(260, Math.round(effectiveChars * 8 + 28)));
};

const formatDecimalValue = (value: number): number | string => {
  if (value === 0) {
    return 0;
  }
  return value.toFixed(1).endsWith('.0') ? value.toFixed(0) : value.toFixed(1);
};

export type ExportColumn = { name: string; key: string; group?: string };

type OnCellClick = (recordId: number, columnKey: string) => void;

export const useLeaveReportsTable = (stats: AllAbsenceStats | null, onCellClick?: OnCellClick) => {
  const [columns, setColumns] = useState<any[]>([]);
  const [exportColumns, setExportColumns] = useState<ExportColumn[]>([]);
  const { t } = useTranslation();
  const { users } = useAppState();

  useEffect(() => {
    if (!stats || !stats.types) {
      setColumns([]);
      setExportColumns([]);
      return;
    }

    const officialAbsences = stats.types.official_absences || [];
    const dayoffs = stats.types.dayoffs || [];
    const nonCustomOfficialAbsences = officialAbsences.filter((absence) => !absence.custom);
    const customOfficialAbsences = officialAbsences.filter((absence) => absence.custom);

    const countersTitle = t('REPORTS.LEAVE_REPORTS.COUNTERS');
    const absencesTitle = t('REPORTS.LEAVE_REPORTS.ABSENCES');
    const otherCountersTitle = t('REPORTS.LEAVE_REPORTS.OTHER_COUNTERS', { defaultValue: 'Other counters' });

    const createOfficialAbsenceColumn = (absence: OfficialAbsence, groupTitle: string) => {
      const absenceName = absence.custom ? absence.name || absence.code : String(t(`HR.COUNTER_TYPES.${absence.code}`) || absence.code);
      const { text: titleText, longestLineLength, longestWordLength } = splitTitleIntoTwoLines(absenceName);
      const colWidth = getTitleWidth(longestLineLength, longestWordLength);

      return {
        columnName: absenceName,
        group: groupTitle,
        title: (
          <Tooltip title={absenceName}>
            <span className="column-title-two-lines">{titleText}</span>
          </Tooltip>
        ),
        key: `counter_${absence.code}`,
        dataIndex: null,
        align: 'center',
        width: colWidth,
        className: '',
        render: (_value: number | undefined, record: any) => {
          const counterValue = record.counters?.[absence.code];
          const poolValue = record.pool?.[absence.code];
          const hasCounter = counterValue !== undefined && counterValue !== null && !isNaN(Number(counterValue));
          if (!hasCounter && (poolValue === undefined || poolValue === null)) {
            return {
              props: {
                style: {
                  backgroundColor: '#fefeffb8',
                },
                className: 'lr-cell-default',
              },
              children: <div></div>,
            };
          }

          const numValue = hasCounter ? Number(counterValue) : 0;
          const poolNum =
            poolValue !== undefined && poolValue !== null && !isNaN(Number(poolValue)) ? Number(poolValue) : null;
          const showPool = poolNum !== null && poolNum > 0;
          const isClickable = numValue > 0 && onCellClick;
          const displayText = showPool
            ? `${formatDecimalValue(numValue)}/${formatDecimalValue(poolNum)}`
            : formatDecimalValue(numValue);

          return {
            props: {
              style: {
                backgroundColor: showPool && numValue > poolNum ? colors.redLight : numValue > 0 ? '#DDFAE6' : '#fefeffb8',
                cursor: isClickable ? 'pointer' : 'default',
              },
              className: numValue > 0 ? 'lr-cell-positive' : 'lr-cell-default',
              onClick: isClickable ? () => onCellClick(record.record_id, `counter_${absence.code}`) : undefined,
            },
            children: <div style={{ color: numValue === 0 && !showPool ? '#ccc' : '#000' }}>{displayText}</div>,
          };
        },
      };
    };

    const nonCustomLegalColumns = nonCustomOfficialAbsences.map((absence) => createOfficialAbsenceColumn(absence, countersTitle));
    const customLegalColumns = customOfficialAbsences.map((absence, index) => {
      const column = createOfficialAbsenceColumn(absence, otherCountersTitle);
      if (index === customOfficialAbsences.length - 1) {
        column.className = `${column.className ? `${column.className} ` : ''}border-right-green`;
      }
      return column;
    });

    const totalCountersBgZero = '#EDF7FF';
    const totalCountersBgPositive = '#D2EBFF';

    const totalCountersColumn = {
      title: (
        <Tooltip title={t('GLOBAL.TOTAL')}>
          <span className="column-title-two-lines">{t('GLOBAL.TOTAL')}</span>
        </Tooltip>
      ),
      columnName: t('GLOBAL.TOTAL'),
      key: 'counters_total',
      dataIndex: null,
      align: 'center' as const,
      width: getTitleWidth(5, 5),
      className: 'border-right-green lr-col-total',
      onHeaderCell: () => ({ style: { backgroundColor: totalCountersBgZero } }),
      render: (_value: unknown, record: any) => {
        const numValue = Number(record.total) || 0;
        const displayValue = formatDecimalValue(numValue);
        return {
          props: {
            style: {
              backgroundColor: numValue > 0 ? totalCountersBgPositive : totalCountersBgZero,
            },
            className: numValue > 0 ? 'lr-cell-total-positive' : 'lr-cell-total',
          },
          children: <div style={{ color: numValue === 0 ? '#ccc' : '#000' }}>{displayValue}</div>,
        };
      },
    };

    const customizedColumns = dayoffs.map((dayoff: Dayoff) => {
      const { text: titleText, longestLineLength, longestWordLength } = splitTitleIntoTwoLines(dayoff.name);
      const colWidth = getTitleWidth(longestLineLength, longestWordLength);

      return {
        columnName: dayoff.name,
        group: absencesTitle,
        title: (
          <Tooltip title={dayoff.name}>
            <span className="column-title-two-lines">{titleText}</span>
          </Tooltip>
        ),
        key: `dayoff_${dayoff.code}`,
        dataIndex: null,
        align: 'center',
        width: colWidth,
        render: (value: number | undefined, record: any) => {
          const dayoffData = record.dayoffs?.[dayoff.code];
          const dayoffValue = dayoffData?.value ?? dayoffData;
          if (dayoffValue === undefined || dayoffValue === null || isNaN(Number(dayoffValue))) {
            return {
              props: {
                style: {
                  backgroundColor: '#F9F9F9',
                },
                className: 'lr-cell-default',
              },
              children: <div></div>,
            };
          }
          const numValue = Number(dayoffValue);
          const isClickable = numValue > 0 && onCellClick;
          return {
            props: {
              style: {
                backgroundColor: numValue > 0 ? '#DDFAE6' : '#F9F9F9',
                cursor: isClickable ? 'pointer' : 'default',
              },
              className: numValue > 0 ? 'lr-cell-positive' : 'lr-cell-default',
              onClick: isClickable ? () => onCellClick(record.record_id, `dayoff_${dayoff.code}`) : undefined,
            },
            children: (
              <div style={{ color: numValue === 0 ? '#ccc' : '#000' }}>
                {numValue === 0 ? 0 : numValue.toFixed(1).endsWith('.0') ? numValue.toFixed(0) : numValue.toFixed(1)}
              </div>
            ),
          };
        },
      };
    });

    const baseText = stats?.base === 'HOURS' ? t('GLOBAL.HOURS') : stats?.base === 'DAYS' ? t('GLOBAL.DAYS') : '';
    const baseLabel = baseText ? `${t('GLOBAL.BASE')} : ${baseText}` : '';

    const nameColumn = {
      title: t('GLOBAL.NAME'),
      columnName: t('GLOBAL.NAME'),
      key: 'displayName',
      dataIndex: null,
      fixed: 'left',
      className: 'border-right-green',
      width: 260,
      render: (text: any, record: any) => {
        const { record_id, firstname, lastname, user_type, picture } = record;
        const user = users.find((u) => u.recordId == String(record_id));
        const initials = firstname && lastname ? `${firstname.charAt(0)}${lastname.charAt(0)}` : '';
        const nameContent = (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {record_id ? (
              <Link to={`/app/team/collaborators/${record_id}`}>
                {firstname} {lastname}
              </Link>
            ) : (
              <span>
                {firstname} {lastname}
              </span>
            )}
            {user_type && <span style={{ fontSize: 11, color: colors.grey }}>{user_type}</span>}
          </div>
        );
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Avatar src={user?.picture}>{initials}</Avatar>
            {nameContent}
          </div>
        );
      },
    };

    setColumns([
      {
        title: baseLabel ? <span className="section-title-one-line">{baseLabel}</span> : null,
        key: 'baseGroup',
        children: [nameColumn],
      },
      {
        title: <span className="section-title-one-line">{countersTitle}</span>,
        key: 'legalLeavesGroup',
        children: [...nonCustomLegalColumns, totalCountersColumn],
      },
      ...(customLegalColumns.length > 0
        ? [
            {
              title: <span className="section-title-one-line">{otherCountersTitle}</span>,
              key: 'otherCountersGroup',
              children: customLegalColumns,
            },
          ]
        : []),
      {
        title: <span className="section-title-one-line">{absencesTitle}</span>,
        key: 'customizedAbsencesGroup',
        children: customizedColumns,
      },
    ]);

    const flat: ExportColumn[] = [
      { name: String(t('GLOBAL.NAME')), key: 'displayName' },
      ...nonCustomLegalColumns.map((c) => ({ name: String(c.columnName), key: c.key, group: c.group })),
      { name: String(t('GLOBAL.TOTAL')), key: 'counters_total' },
      ...customLegalColumns.map((c) => ({ name: String(c.columnName), key: c.key, group: c.group })),
      ...customizedColumns.map((c) => ({ name: String(c.columnName), key: c.key, group: c.group })),
    ];
    setExportColumns(flat);
  }, [stats, t, users]);

  return { columns, exportColumns };
};
