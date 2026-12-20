import { useAppState } from '@/hooks/use-app-state';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IHrSheetCode } from '@/types/reports/timesheets/code.model';
import { IHrSheet, IHrSheetTimesheets } from '@/types/reports/timesheets/sheet.model';
import { convertDecimalHourToTime, getDatesBetweenDates, hasFeature } from '@/utils';
import { summarizeCondition } from '@/pages/app/settings/hr/hr-rules-v2/helpers';
import { Button, Form, Input, Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const isQuantity = (dates: any) => Object.values(dates ?? {}).some((cell: any) => cell?.unit === 'quantity');

export const useHrSheetTable = (
  sheet: IHrSheet,
  result: IHrSheetTimesheets,
  format: 'hh:mm' | 'h,m',
  userId: any,
  selectedDate: string | null,
  newCodes: any[],
  invalidInputKeys: string[],
  sheetCodes: IHrSheetCode[],
  onValidateSheet: () => void,
  onInvalidate: () => void,
  onSelectDate: (date: string) => void,
  onFinalChange: (codeId: string, key: string, value: string, inputKey: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { features, featuresContext, userCategories, sections } = useAppState();

  // Threshold above which a shift / clocking is considered abnormal
  // (clocking left open, forgotten clock-out…). 24h is the canonical
  // limit per Belgian labour law — anything beyond is a data error.
  const LONG_SHIFT_MINUTES = 24 * 60;

  /**
   * Renders the underlying shifts / clockings of a given day inside a
   * tooltip and flags the abnormal ones (>= 24h worked or unclosed
   * clocking). Returns null when there is nothing to show, so the
   * caller can render the bare cell value without a tooltip wrapper.
   *
   * `viewFilter` semantics:
   *   - 'PLANNED' / 'CLOCKIN' = only worked rows of that view, absences excluded
   *   - 'DAYOFF'              = only absence rows (`absence === true`)
   *   - undefined             = everything (worked + absences)
   *
   * Note that the upstream payload tags every origin with shiftType
   * 'PLANNED' or 'CLOCKIN' regardless of whether it is a real
   * prestation or an absence; the absence flag carries the dayoff
   * info. We must therefore filter on `o.absence` for DAYOFF rows.
   */
  const renderDayTooltip = (date: string, viewFilter?: 'PLANNED' | 'CLOCKIN' | 'DAYOFF') => {
    const origins = (sheet.ORIGIN?.[date] ?? []) as any[];
    if (origins.length === 0) return { tooltip: null, hasAlert: false };

    const filtered = origins.filter((o: any) => {
      if (viewFilter === 'DAYOFF') return Boolean(o.absence);
      if (viewFilter === 'PLANNED') return o.shiftType === 'PLANNED' && !o.absence;
      if (viewFilter === 'CLOCKIN') return o.shiftType === 'CLOCKIN' && !o.absence;
      // No filter → show everything we have for the day.
      return true;
    });
    if (filtered.length === 0) return { tooltip: null, hasAlert: false };

    const lines = filtered.map((o: any, idx: number) => {
      const worktimeMin = parseFloat(String(o.worktime ?? 0));
      const isLong = worktimeMin >= LONG_SHIFT_MINUTES;
      const isUnclosed = !o.endTime || (o.endTime === '00:00' && o.startDate === o.endDate);
      const label = o.absence
        ? t('REPORTS.TIMESHEETS.DAYOFF', 'Day off')
        : o.shiftType === 'CLOCKIN'
          ? t('REPORTS.TIMESHEETS.CLOCKING', 'Clocking')
          : t('REPORTS.TIMESHEETS.SHIFT', 'Shift');
      return (
        <div key={`${date}-${idx}`} style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
          <span style={{ fontSize: 11, opacity: 0.7, textTransform: 'uppercase' }}>{label}</span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            {o.startTime ?? '?'} → {o.endTime ?? '?'}
            {o.startDate !== o.endDate ? (
              <span style={{ opacity: 0.6, marginLeft: 4 }}>
                ({t('REPORTS.TIMESHEETS.NEXT_DAY_SHORT', 'next day')})
              </span>
            ) : null}
          </span>
          {(isLong || isUnclosed) && (
            <span style={{ color: '#ffd666' }}>
              <i className="icon-attention" />{' '}
              {isLong
                ? t('REPORTS.TIMESHEETS.SHIFT_TOO_LONG', '>24h')
                : t('REPORTS.TIMESHEETS.SHIFT_UNCLOSED', 'unclosed')}
            </span>
          )}
        </div>
      );
    });

    const hasAlert = filtered.some((o: any) => parseFloat(String(o.worktime ?? 0)) >= LONG_SHIFT_MINUTES);

    // Sum paid + unpaid pauses across the visible shifts (in minutes).
    // The backend stores them per-shift in shyfts_clockin_breaks /
    // shyfts; the response carries them on each ShiftOriginData row.
    const totalPauseUnpaid = filtered.reduce(
      (sum: number, o: any) => sum + parseFloat(String(o.pause_unpaid ?? 0)),
      0,
    );
    const totalPausePaid = filtered.reduce(
      (sum: number, o: any) => sum + parseFloat(String(o.pause_paid ?? 0)),
      0,
    );
    const formatMinutes = (mins: number): string => {
      if (mins <= 0) return '0';
      const h = Math.floor(mins / 60);
      const m = Math.round(mins % 60);
      if (h === 0) return `${m}m`;
      if (m === 0) return `${h}h`;
      return `${h}h${m.toString().padStart(2, '0')}`;
    };
    const showPauseLine = totalPauseUnpaid > 0 || totalPausePaid > 0;

    return {
      tooltip: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {lines}
          {showPauseLine && (
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'baseline',
                marginTop: 4,
                paddingTop: 6,
                borderTop: '1px solid rgba(255,255,255,0.15)',
                fontSize: 12,
              }}
            >
              <span style={{ opacity: 0.7, textTransform: 'uppercase', fontSize: 11 }}>
                {t('REPORTS.TIMESHEETS.PAUSES', 'Pauses')}
              </span>
              {totalPauseUnpaid > 0 && (
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {t('REPORTS.TIMESHEETS.PAUSE_UNPAID', 'Unpaid')} {formatMinutes(totalPauseUnpaid)}
                </span>
              )}
              {totalPausePaid > 0 && (
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {t('REPORTS.TIMESHEETS.PAUSE_PAID', 'Paid')} {formatMinutes(totalPausePaid)}
                </span>
              )}
            </div>
          )}
        </div>
      ),
      hasAlert,
    };
  };

  /**
   * Wraps `inner` with a tooltip showing the shifts of the day (filtered
   * by viewType when supplied). When the day contains an abnormal shift,
   * a small warning icon is appended next to the value.
   */
  const wrapWithDayTooltip = (
    date: string,
    inner: React.ReactNode,
    shiftType?: 'PLANNED' | 'CLOCKIN' | 'DAYOFF',
  ): React.ReactNode => {
    const { tooltip, hasAlert } = renderDayTooltip(date, shiftType);
    if (!tooltip) return inner;
    return (
      <Tooltip overlay={tooltip}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {inner}
          {hasAlert ? (
            <i
              className="icon-attention"
              style={{ color: '#fa8c16', fontSize: 11 }}
              aria-label={t('REPORTS.TIMESHEETS.SHIFT_TOO_LONG', '>24h')}
            />
          ) : null}
        </span>
      </Tooltip>
    );
  };

  useEffect(() => {
    const columnsToAdd = [];
    const monthStart = moment.unix(sheet.PARAMS.range.start);
    const monthEnd = !sheet.PARAMS.fullmonth
      ? moment.unix(sheet.PARAMS.range.end)
      : moment.unix(sheet.PARAMS.range.end).endOf('week');

    columnsToAdd.push({
      title: () => {
        if (sheet.PARAMS.validated && typeof sheet.PARAMS.validated == 'string') {
          return (
            <div className="validated-sheet">
              <span className="title">{t('REPORTS.TIMESHEETS.VALIDATED_SHEET')}</span>
              <span className="description">
                {moment(sheet.PARAMS.validated).format('L')} {moment(sheet.PARAMS.validated).format('HH:mm')}
              </span>
              <span className="invalidate-button" onClick={onInvalidate}>
                <i className="icon-delete" />
              </span>
            </div>
          );
        }
        return (
          <Button type="primary" block className="validate-sheet" onClick={onValidateSheet}>
            {t('REPORTS.TIMESHEETS.VALIDATE_SHEET')}
          </Button>
        );
      },
      dataIndex: 'title',
      fixed: 'left',
      className: 'left-cell',
      render: (text: string, data: any) => {
        if (!data) return;
        if (data.key.includes('empty')) return <span className="empty"></span>;
        if (data.key.includes('subheader')) return <span className="subheader">{data.title}</span>;
        const title = data['title'];
        if (!title) return;
        return title;
      },
    });

    let weekNumber = 0;
    while (monthStart.isSameOrBefore(monthEnd)) {
      const formattedDate = monthStart.format('ddd');
      const dayNumber = parseInt(monthStart.format('D'));
      const key = monthStart.format('YYYY-MM-DD');
      const selected = key == selectedDate;

      const plannedMissing = sheet.ORIGIN[key] && !sheet.ORIGIN[key].find((shift) => shift.shiftType == 'PLANNED');
      const clockingMissing =
        hasFeature(features, FeatureSlug.CLOCKING) &&
        sheet.ORIGIN[key] &&
        !sheet.ORIGIN[key].find((shift) => shift.shiftType == 'CLOCKIN');
      const longShifts = (sheet.ORIGIN?.[key] ?? []).filter(
        (shift: any) => parseFloat(String(shift.worktime ?? 0)) >= LONG_SHIFT_MINUTES,
      );
      const hasLongShift = longShifts.length > 0;
      // Backend exposes clockings the employee left open in
      // sheet.WARNINGS.UNCLOSED_CLOCKINGS (one entry per open row).
      // Filter to the current day so we can flag the column header.
      const unclosedClockings = ((sheet as any).WARNINGS?.UNCLOSED_CLOCKINGS ?? []).filter(
        (uc: any) => uc.startDate === key,
      );
      const hasUnclosed = unclosedClockings.length > 0;

      columnsToAdd.push({
        title: (
          <div className="column-name" onClick={() => onSelectDate(key)}>
            <span className="day">{formattedDate}</span>
            <span className="date">
              {dayNumber <= 9 ? '0' : ''}
              {dayNumber}/{moment(key).month() + 1 <= 9 ? '0' : ''}
              {moment(key).month() + 1}
            </span>
            {(plannedMissing || clockingMissing) && (
              <Tooltip
                overlay={<span>{t(`REPORTS.TIMESHEETS.MISSING.${plannedMissing ? 'PLANNED' : 'CLOCKING'}`)}</span>}
              >
                <span className={`alert-dot ${plannedMissing ? 'planned' : clockingMissing ? 'clocking' : ''}`}></span>
              </Tooltip>
            )}
            {hasUnclosed && (
              <Tooltip
                overlay={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span>
                      {t(
                        'REPORTS.TIMESHEETS.UNCLOSED_CLOCKING_WARNING',
                        'Unclosed clocking detected. The employee never clocked out — fix the row before validating.',
                      )}
                    </span>
                    {unclosedClockings.map((uc: any, i: number) => (
                      <span key={`unclosed-${i}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {t('REPORTS.TIMESHEETS.CLOCKING', 'Clocking')} {uc.startTime} →{' '}
                        <span style={{ opacity: 0.7 }}>{t('REPORTS.TIMESHEETS.UNCLOSED', 'unclosed')}</span>
                      </span>
                    ))}
                  </div>
                }
              >
                <i
                  className="icon-attention"
                  style={{ color: '#ff4d4f', fontSize: 12, marginLeft: 4 }}
                  aria-label={t('REPORTS.TIMESHEETS.UNCLOSED', 'unclosed')}
                />
              </Tooltip>
            )}
            {hasLongShift && (
              <Tooltip
                overlay={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span>
                      {t(
                        'REPORTS.TIMESHEETS.LONG_SHIFT_WARNING',
                        'Shift longer than 24h detected. Most likely a forgotten clock-out.',
                      )}
                    </span>
                    {longShifts.map((s: any, i: number) => (
                      <span key={i} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {s.shiftType === 'CLOCKIN'
                          ? t('REPORTS.TIMESHEETS.CLOCKING', 'Clocking')
                          : t('REPORTS.TIMESHEETS.SHIFT', 'Shift')}{' '}
                        {s.startTime} → {s.endTime}
                        {s.startDate !== s.endDate ? ' (+1)' : ''}
                      </span>
                    ))}
                  </div>
                }
              >
                <i
                  className="icon-attention"
                  style={{ color: '#fa8c16', fontSize: 12, marginLeft: 4 }}
                  aria-label={t('REPORTS.TIMESHEETS.SHIFT_TOO_LONG', '>24h')}
                />
              </Tooltip>
            )}
          </div>
        ),
        dataIndex: key,
        key,
        align: 'center',
        className: `${selected ? 'selected' : ''}`,
        render: (text: string, data: any) => {
          if (!data) return;
          if (data.key.includes('empty')) return <span className="empty"></span>;
          if (data.key.includes('subheader')) return <span className="subheader"></span>;

          if (data.key.includes('rules') || data.key.includes('dayoff')) {
            let day = data.data[key];
            if (!day || typeof day == 'string') return;
            const formattedHour = day.unit === 'quantity' ? String(day.value) : convertDecimalHourToTime(day.value, format);

            if (data.key.includes('rules')) {
              // When the V2 engine produced this code, show which rule did
              // (instead of the generic shift/pause tooltip).
              const ruleId = day.rule_id;
              const ruleName = day.rule_name;
              const ruleMeta = (sheet as any).RULES_META?.[ruleId];
              if (ruleId || (ruleName && String(ruleName).trim() !== '')) {
                let label: string;
                if (ruleName && String(ruleName).trim() !== '') {
                  // Named rule: show its title.
                  label = ruleName;
                } else {
                  // Unnamed rule: fall back to its condition summary (same
                  // wording as the rules page); the code itself is already
                  // shown on the row.
                  const conds = (ruleMeta?.conditions ?? []) as any[];
                  const condSummary = conds
                    .map((c) => summarizeCondition(c, t, userCategories ?? [], sections ?? []))
                    .filter((s: string) => s && s.trim() !== '')
                    .join(' + ');
                  label = condSummary || t('REPORTS.TIMESHEETS.RULE_NUMBER', 'Règle #{{id}}', { id: ruleId });
                }
                return (
                  <Tooltip overlay={`${t('REPORTS.TIMESHEETS.RULE_APPLIED', 'Règle appliquée')} : ${label}`}>
                    <span className={`rule-cell ${day.type}`}>{formattedHour}</span>
                  </Tooltip>
                );
              }
              const filterType = sheet.PARAMS?.type === 'CLOCKING' ? 'CLOCKIN' : 'PLANNED';
              return wrapWithDayTooltip(
                key,
                <span className={`rule-cell ${day.type}`}>{formattedHour}</span>,
                filterType,
              );
            }

            return wrapWithDayTooltip(key, <span>{formattedHour}</span>, 'DAYOFF');
          }

          if (data.key.includes('sent')) {
            if (data.key == 'sent-new--1') {
              return;
            }

            const codeId = data.codeId;
            if (isQuantity(result[codeId])) return <span>{result[codeId]?.[key]?.value ?? ''}</span>;
            const modifiedCode = sheet.MODIFIED[codeId];
            const found = modifiedCode ? modifiedCode[key] : null;
            const modified = found ? true : false;
            const inputKey = `sent-input-${data.codeId}-${key}`;
            const invalid = invalidInputKeys.includes(inputKey);

            return (
              <Form.Item name={['sent', data.codeId, key]} style={{ margin: 0 }}>
                <Input
                  id={inputKey}
                  className={`sent-input ${modified ? 'modified' : ''} ${invalid ? 'invalid' : ''}`}
                  placeholder={format == 'h,m' ? '0,0' : '00:00'}
                  onChange={(e) => onFinalChange(data.codeId, key, e.target.value, inputKey)}
                  maxLength={5}
                />
              </Form.Item>
            );
          }

          if (!data.data[0]) return;
          let day = data.data[0][key];
          if (!day || typeof day == 'string') return;
          const formattedHour = day.unit === 'quantity' ? String(day.value) : convertDecimalHourToTime(day.value, format);

          // Determine if this is a planned or clocking row from the
          // row's key (set in HrSheetTable.tsx as 'planned'/'clocking').
          const rowKey = String(data.key ?? '');
          const filterType: 'PLANNED' | 'CLOCKIN' | undefined = rowKey.startsWith('planned')
            ? 'PLANNED'
            : rowKey.startsWith('clocking')
              ? 'CLOCKIN'
              : undefined;

          return wrapWithDayTooltip(key, <span>{formattedHour}</span>, filterType);
        },
      });
      monthStart.add(1, 'day');

      if (monthStart.day() === 1 || monthStart.startOf('day').isAfter(monthEnd.startOf('day'))) {
        weekNumber++;
        let end = moment(key);
        let start = weekNumber == 1 ? moment.unix(sheet.PARAMS.range.start) : end.clone().startOf('week');
        let weekDates = getDatesBetweenDates(start, end);
        columnsToAdd.push({
          title: `${t('GLOBAL.WEEK_SHORT')}${weekNumber}`,
          dataIndex: `week-${weekNumber}`,
          key: `week-${weekNumber}-${userId}`,
          align: 'center',
          className: 'week-cell',
          render: (text: string, data: any) => {
            if (!data) return;
            if (data.key.includes('empty')) return <span className="empty"></span>;
            if (data.key == 'subheader-1') return <span className="subheader"></span>;

            if (data.key == 'subheader-2') {
              const data = sheet.RULES[sheet.PARAMS.type == 'SHIFT' ? 'PLANNED' : 'CLOCKIN'] as any;
              const sums: any = {};

              weekDates.forEach((date) => {
                let sum = 0;
                for (const key in data) {
                  if (data[key][date] && data[key][date].unit !== 'quantity') {
                    sum += data[key][date].value;
                  }
                }
                sums[date] = sum;
              });
              const value: any = Object.values(sums).reduce(
                (accumulator: any, currentValue: any) => accumulator + currentValue,
                0,
              );

              const formattedHour = convertDecimalHourToTime(value, format);
              return `${formattedHour}`;
            }
            if (data.key == 'subheader-3') {
              const data = sheet.DAYOFF as any;
              const sums: any = {};

              weekDates.forEach((date) => {
                let sum = 0;
                for (const key in data) {
                  if (data[key][date] && data[key][date].unit !== 'quantity') {
                    sum += data[key][date].value;
                  }
                }
                sums[date] = sum;
              });
              const value: any = Object.values(sums).reduce(
                (accumulator: any, currentValue: any) => accumulator + currentValue,
                0,
              );

              const formattedHour = convertDecimalHourToTime(value, format);
              return `${formattedHour}`;
            }

            if (data.key == 'sent-new--1') {
              return;
            }

            if (data.key.includes('rules') || data.key.includes('dayoff')) {
              const values = weekDates
                .map((date) => data.data[date])
                .filter((element) => element !== undefined)
                .map((element) => (typeof element != 'string' ? element.value : 0));
              const sum = values.reduce((sum, value) => sum + value, 0);
              const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

              return `${formattedHour}`;
            }
            if (data.key == 'subheader-4') {
              const data = result;
              const sums: any = {};

              weekDates.forEach((date) => {
                let sum = 0;
                for (const key in data) {
                  if (data[key][date] && data[key][date].unit !== 'quantity') {
                    sum += data[key][date].value < 0 ? 0 : data[key][date].value;
                  }
                }
                sums[date] = sum;
              });
              const value: any = Object.values(sums).reduce(
                (accumulator: any, currentValue: any) => accumulator + currentValue,
                0,
              );

              const formattedHour = convertDecimalHourToTime(value, format);
              return `${formattedHour}`;
            }

            if (data.key == 'sent-new--1') {
              return;
            }

            if (data.key.includes('rules') || data.key.includes('dayoff')) {
              const values = weekDates
                .map((date) => data.data[date])
                .filter((element) => element !== undefined)
                .map((element) => (typeof element != 'string' ? element.value : 0));
              const sum = values.reduce((sum, value) => sum + value, 0);
              const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

              return `${formattedHour}`;
            }

            if (data.key.includes('sent')) {
              const codeId = data.codeId;
              if (!codeId) return;

              const records = result[codeId];

              if (records) {
                const filtered = Object.fromEntries(
                  Object.entries(records).filter(([key, value]) => weekDates.includes(key)),
                );
                const values = Object.values(filtered).map((record: any) => record.value);
                const sum = values.reduce((sum, value) => sum + value, 0);
                const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

                return `${formattedHour}`;
              } else {
                return format == 'hh:mm' ? '00:00' : '0,0';
              }
            }

            const values = weekDates
              .map((date) => (data.data[0] ? data.data[0][date] : data.data[key]))
              .filter((element) => element !== undefined)
              .map((element) => (typeof element != 'string' ? element.value : 0));
            const sum = values.reduce((sum, value) => sum + value, 0);
            const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);
            return `${formattedHour}`;
          },
        });
      }
    }

    columnsToAdd.push({
      title: t('GLOBAL.TOTAL'),
      dataIndex: 'total',
      key: `total-${userId}`,
      align: 'center',
      fixed: 'right',
      className: 'right-cell',
      render: (text: string, data: any) => {
        if (!data) return;
        if (data.key.includes('empty')) return <span className="empty"></span>;
        if (data.key.includes('subheader')) {
          if (data.key == 'subheader-2') {
            const values = Object.values(sheet.RULES[sheet.PARAMS.type == 'SHIFT' ? 'PLANNED' : 'CLOCKIN']);
            const records = values.reduce((accumulator, currentValue: any) => {
              return accumulator.concat(Object.values(currentValue));
            }, []);
            const total = records.reduce((accumulator, currentValue: any) => {
              return accumulator + (currentValue.unit === 'quantity' ? 0 : currentValue.value);
            }, 0);
            return <span className="subheader">{convertDecimalHourToTime(total, format)}</span>;
          }
          if (data.key == 'subheader-3') {
            const values = Object.values(sheet.DAYOFF);
            const records = values.reduce((accumulator, currentValue: any) => {
              return accumulator.concat(Object.values(currentValue));
            }, []);
            const total = records.reduce((accumulator, currentValue: any) => {
              return accumulator + (currentValue.unit === 'quantity' ? 0 : currentValue.value);
            }, 0);
            return <span className="subheader">{convertDecimalHourToTime(total, format)}</span>;
          }
          if (data.key == 'subheader-4') {
            const values = Object.values(result);

            const records = values.reduce((accumulator, currentValue: any) => {
              return accumulator.concat(Object.values(currentValue));
            }, []);
            const total = records.reduce((accumulator, currentValue: any) => {
              return accumulator + (currentValue.unit === 'quantity' ? 0 : currentValue.value);
            }, 0);
            return <span className="subheader">{convertDecimalHourToTime(total, format)}</span>;
          }
          return <span className="subheader"></span>;
        }
        if (data.key == 'sent-new--1') {
          return;
        }

        let monthDates = getDatesBetweenDates(
          moment.unix(sheet.PARAMS.range.start),
          moment.unix(sheet.PARAMS.range.end),
        );

        if (data.key.includes('rules') || data.key.includes('dayoff')) {
          const values = monthDates
            .map((date) => data.data[date])
            .filter((element) => element !== undefined)
            .map((element) => (typeof element != 'string' ? element.value : 0));

          const sum = values.reduce((sum, value) => sum + value, 0);
          const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

          return `${formattedHour}`;
        }

        if (data.key.includes('sent')) {
          const codeId = data.codeId;
          if (!codeId) return;

          const records = result[codeId];

          if (records) {
            const values = Object.values(records).map((record) => record.value);
            const sum = values.reduce((sum, value) => sum + value, 0);
            const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

            return `${formattedHour}`;
          } else {
            return format == 'hh:mm' ? '00:00' : '0,0';
          }
        }

        if (data.data.length == 0) return;

        const values = monthDates
          .map((date) => data.data[0][date])
          .filter((element) => element !== undefined)
          .map((element) => (typeof element != 'string' ? element.value : 0));

        const sum = values.reduce((sum, value) => sum + value, 0);
        const formattedHour = isQuantity(data.key.includes('sent') ? result[data.codeId] : data.data) ? String(sum) : convertDecimalHourToTime(sum, format);

        return `${formattedHour}`;
      },
    });

    setColumns(columnsToAdd);
  }, [sheet, format, selectedDate, result, userId, invalidInputKeys, newCodes, sheetCodes]);

  return { columns };
};
