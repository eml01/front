import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { QuestionCircleOutlined, RightOutlined, DownOutlined } from '@ant-design/icons';
import { BackTop, message, Skeleton } from 'antd';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { exportCategoryReport } from './api';
import CollaboratorActions from './components/CollaboratorActions';
import Header from './components/Header';
import RecalculationBanner from './components/RecalculationBanner';
import { useCategoryReport } from './hooks/use-category-report';
import { useCategoryReportRecalculation } from './hooks/use-category-report-recalculation';
import {
  CategoryReportGranularity,
  CategoryReportParams,
  ICategoryReportGroup,
  ICategoryReportRow,
} from './types';
import { deltaStyle, formatDays, formatDuration, formatSignedDuration } from './utils/format';
moment.tz.setDefault('Atlantic/Reykjavik');

/** Beyond this, the displayed counters are old enough to warrant a warning. */
const STALE_AFTER_MINUTES = 120;


interface Props {
  className?: string;
}

const AppReportsCategoryReport: React.FC<Props> = ({ className }) => {
  const {
    state: { activeDepartment, activeDepartmentId, activeSection },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });

  const [granularity, setGranularity] = useState<CategoryReportGranularity>('week');
  const [anchor, setAnchor] = useState<Moment>(moment());
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [userCategoryId, setUserCategoryId] = useState<string | null>(null);
  const [includeWithoutWork, setIncludeWithoutWork] = useState<boolean>(false);
  const [decimals, setDecimals] = useState<boolean>(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // The picker hands back a day inside the chosen unit; the report always
  // covers it whole, so the bounds come from the unit, never from the click.
  const period = useMemo(
    (): [Moment, Moment] => [anchor.clone().startOf(granularity), anchor.clone().endOf(granularity)],
    [anchor, granularity],
  );

  const params = useMemo<CategoryReportParams>(
    () => ({
      start: period[0].clone().startOf('day').unix(),
      end: period[1].clone().startOf('day').unix(),
      source: 'PROFILE',
      includeWithoutWork,
      // A globally active section wins: it scopes every screen of the app.
      sectionId: activeSection || sectionId,
      userCategoryId,
    }),
    [period, includeWithoutWork, activeSection, sectionId, userCategoryId],
  );

  const { report, isLoading, refetch } = useCategoryReport(activeDepartmentId, params);

  const recalculation = useCategoryReportRecalculation({
    onDone: (result) => {
      refetch();
      if (result.failed > 0) {
        return;
      }
      message.success(t('REPORTS.CATEGORY_REPORT.RECALCULATED', { count: result.total }));
    },
    onError: () => message.error(t('GLOBAL.AN_ERROR_OCCURRED')),
  });

  const calculatedAt = report?.countersCalculatedAt ? moment(report.countersCalculatedAt) : null;
  const isStale = !!calculatedAt && moment().diff(calculatedAt, 'minutes') > STALE_AFTER_MINUTES;

  const freshnessLabel = calculatedAt
    ? t(isStale ? 'REPORTS.CATEGORY_REPORT.COUNTERS_STALE' : 'REPORTS.CATEGORY_REPORT.COUNTERS_FRESH', {
        date: calculatedAt.format('L LT'),
        ago: calculatedAt.fromNow(),
      })
    : null;

  const scopeLabel = report
    ? `${report.totals.headcount} ${t('REPORTS.CATEGORY_REPORT.COLLABORATORS')} · ${activeDepartment?.company || ''}`
    : '';

  /**
   * `<shortcode>_categorie_<from>_<to>.xlsx`, so a folder of exports sorts by
   * venue and the period is readable without opening anything. Falls back to
   * the report name when the department carries no shortcode.
   */
  const exportFileName = () =>
    [
      activeDepartment?.shortcode || t('REPORTS.CATEGORY_REPORT.TITLE'),
      'categorie',
      period[0].format('DD-MM-YYYY'),
      `${period[1].format('DD-MM-YYYY')}.xlsx`,
    ].join('_');

  const onExport = async () => {
    setIsExporting(true);
    try {
      const { response } = await exportCategoryReport(params);
      const url = window.URL.createObjectURL(response);
      const link = document.createElement('a');
      link.href = url;
      link.download = exportFileName();
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      message.error(t('GLOBAL.MESSAGE_DOWNLOAD_ERROR'));
    } finally {
      setIsExporting(false);
    }
  };


  const groupKey = (group: ICategoryReportGroup) => group.id || 'none';

  const toggleGroup = (key: string) => setCollapsed((state) => ({ ...state, [key]: !state[key] }));
  const expandAll = () => setCollapsed({});
  const collapseAll = () =>
    setCollapsed(
      (report?.groups || []).reduce((acc: Record<string, boolean>, group) => {
        acc[groupKey(group)] = true;
        return acc;
      }, {}),
    );

  const renderRow = (row: ICategoryReportRow) => (
    <tr key={`row_${row.recordId}`} className={row.withoutWork ? 'without-work' : ''}>
      <td className="name">
        <div>
          <CollaboratorActions
            recordId={row.recordId}
            displayName={row.displayName}
            periodStart={period[0]}
          />
          {row.calculationSource && (
            <span className="badge" title={t('GLOBAL.GENERAL_WORKTIME_CALCULATION_METHOD')}>
              {t(row.calculationSource === 'CLOCKED' ? 'GLOBAL.CLOCKING_HOURS' : 'GLOBAL.PLANNED_HOURS')}
            </span>
          )}
          {row.withoutWork && <span className="badge danger">{t('REPORTS.CATEGORY_REPORT.NO_PRESTATION')}</span>}
          {row.workingTimeRegime && (
            <span className="badge">{t(`CONTRACTS.REGIME_TYPES.${row.workingTimeRegime}`)}</span>
          )}
        </div>
      </td>
      <td className="num">{formatDays(row.workedDays)}</td>
      <td className="num dim">{row.absenceDays ? formatDays(row.absenceDays) : '—'}</td>
      <td className="num dim">{row.contractDaysWeek ?? '—'}</td>
      <td className="num dim">{row.contractHoursWeek ?? '—'}</td>
      <td className="num">{formatDuration(row.totalMinutes, decimals)}</td>
      <td className="num dim">{formatDuration(row.contractedMinutes, decimals)}</td>
      <td className="num">
        <span style={deltaStyle(row.deltaMinutes)}>{formatSignedDuration(row.deltaMinutes, decimals)}</span>
      </td>
    </tr>
  );

  return (
    <TableView className={className}>
      <Header
        anchor={anchor}
        setAnchor={setAnchor}
        granularity={granularity}
        setGranularity={setGranularity}
        sectionId={sectionId}
        setSectionId={setSectionId}
        userCategoryId={userCategoryId}
        setUserCategoryId={setUserCategoryId}
        includeWithoutWork={includeWithoutWork}
        setIncludeWithoutWork={setIncludeWithoutWork}
        decimals={decimals}
        setDecimals={setDecimals}
        freshnessLabel={freshnessLabel}
        isStale={isStale}
        scopeLabel={scopeLabel}
        isRecalculating={!!recalculation.isRunning}
        onRecalculate={() => recalculation.start(params)}
        isExporting={isExporting}
        onExport={onExport}
      />

      {recalculation.recalculation && (
        <RecalculationBanner
          recalculation={recalculation.recalculation}
          calculatedAtLabel={calculatedAt ? calculatedAt.format('L LT') : null}
          onRetry={() => recalculation.start(params)}
          onDismiss={recalculation.dismiss}
        />
      )}

      <div className="counts">
        <div className="left">
          <span>
            <strong>{report?.totals.headcount ?? 0}</strong> {t('REPORTS.CATEGORY_REPORT.COLLABORATORS')}
          </span>
          <span className="sep">·</span>
          <span>
            <strong>{report?.groups.length ?? 0}</strong> {t('REPORTS.CATEGORY_REPORT.CATEGORIES')}
          </span>
          {!!report?.withoutWorkCount && (
            <React.Fragment>
              <span className="sep">·</span>
              <span className="danger">
                {report.withoutWorkCount} {t('REPORTS.CATEGORY_REPORT.WITHOUT_WORK_COUNT')}
              </span>
            </React.Fragment>
          )}
        </div>
        <div className="right">
          <button type="button" onClick={expandAll}>
            {t('REPORTS.CATEGORY_REPORT.EXPAND_ALL')}
          </button>
          <span className="sep">·</span>
          <button type="button" onClick={collapseAll}>
            {t('REPORTS.CATEGORY_REPORT.COLLAPSE_ALL')}
          </button>
        </div>
      </div>

      <div className="table-wrapper">
        {isLoading && !report && <Skeleton active paragraph={{ rows: 10 }} />}

        {!isLoading && report && report.groups.length === 0 && (
          <div className="empty">{t('GLOBAL.NO_DATA')}</div>
        )}

        {report && report.groups.length > 0 && (
          <table className="report-table">
            <thead>
              <tr>
                <th className="col-name">{t('REPORTS.CATEGORY_REPORT.COLUMNS.COLLABORATOR')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.DAYS')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.ABSENCES')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.DAYS_PER_WEEK')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.HOURS_PER_WEEK')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.TOTAL_TIME')}</th>
                <th className="num">{t('REPORTS.CATEGORY_REPORT.COLUMNS.CONTRACTED')}</th>
                <th className="num strong">{t('REPORTS.CATEGORY_REPORT.COLUMNS.DELTA')}</th>
              </tr>
            </thead>

            {report.groups.map((group) => {
              const key = groupKey(group);
              const isCollapsed = !!collapsed[key];

              return (
                <tbody key={`group_${key}`}>
                  <tr className="group" onClick={() => toggleGroup(key)}>
                    <td>
                      <div className="group-name">
                        {isCollapsed ? <RightOutlined /> : <DownOutlined />}
                        <span className="label">{group.name}</span>
                        <span className="count">{group.totals.headcount}</span>
                      </div>
                    </td>
                    <td className="num">{formatDays(group.totals.workedDays)}</td>
                    <td className="num">{group.totals.absenceDays ? formatDays(group.totals.absenceDays) : '—'}</td>
                    <td className="num" />
                    <td className="num" />
                    <td className="num">{formatDuration(group.totals.totalMinutes, decimals)}</td>
                    <td className="num">{formatDuration(group.totals.contractedMinutes, decimals)}</td>
                    <td className="num">
                      <span style={deltaStyle(group.totals.deltaMinutes, true)}>
                        {formatSignedDuration(group.totals.deltaMinutes, decimals)}
                      </span>
                    </td>
                  </tr>
                  {!isCollapsed && group.rows.map(renderRow)}
                </tbody>
              );
            })}

            <tfoot>
              <tr>
                <td>{t('REPORTS.CATEGORY_REPORT.GRAND_TOTAL')}</td>
                <td className="num">{formatDays(report.totals.workedDays)}</td>
                <td className="num">{report.totals.absenceDays ? formatDays(report.totals.absenceDays) : '—'}</td>
                <td className="num" />
                <td className="num" />
                <td className="num">{formatDuration(report.totals.totalMinutes, decimals)}</td>
                <td className="num">{formatDuration(report.totals.contractedMinutes, decimals)}</td>
                <td className="num">
                  <span style={deltaStyle(report.totals.deltaMinutes, true)}>
                    {formatSignedDuration(report.totals.deltaMinutes, decimals)}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      <div className="footnote">
        <QuestionCircleOutlined />
        <span>
          {t('REPORTS.CATEGORY_REPORT.PROFILE_FOOTNOTE')}
        </span>
      </div>

      <BackTop />
    </TableView>
  );
};

export default styled(AppReportsCategoryReport)`
  .counts {
    margin: 14px 18px 0;
    padding-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid #eaecf0;
    font-size: 12.5px;
    color: #51657a;

    .left,
    .right {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    strong {
      color: #1f2c3d;
      font-weight: 600;
    }

    .sep {
      color: #d0d5dd;
    }

    .danger {
      color: #c4483a;
    }

    button {
      border: none;
      background: none;
      font-family: inherit;
      font-size: 12.5px;
      color: #51657a;
      cursor: pointer;
      padding: 0;

      &:hover {
        color: #00a651;
      }
    }
  }

  .table-wrapper {
    padding: 0 18px 18px;
    overflow-x: auto;
  }

  .empty {
    padding: 48px 0;
    text-align: center;
    color: #98a2b3;
    font-size: 13px;
  }

  .report-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-variant-numeric: tabular-nums;
    min-width: 976px;
  }

  .report-table th {
    text-align: right;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #98a2b3;
    padding: 9px 10px;
    border-bottom: 1px solid #eaecf0;
    white-space: nowrap;

    &.col-name {
      width: 340px;
      text-align: left;
    }

    &.strong {
      color: #1f2c3d;
    }
  }

  .report-table th.num:nth-child(2) {
    width: 92px;
  }
  .report-table th.num:nth-child(3) {
    width: 84px;
  }
  .report-table th.num:nth-child(4) {
    width: 78px;
  }
  .report-table th.num:nth-child(5) {
    width: 74px;
  }
  .report-table th.num:nth-child(6) {
    width: 100px;
  }
  .report-table th.num:nth-child(7) {
    width: 96px;
  }
  .report-table th.num:nth-child(8) {
    width: 112px;
  }

  .report-table td {
    padding: 0 10px;
    height: 33px;
    border-bottom: 1px solid #f5f7fa;
    font-size: 12.5px;
    color: #1f2c3d;
    white-space: nowrap;

    &.num {
      text-align: right;
    }

    &.dim {
      color: #98a2b3;
    }
  }

  .report-table tr.group {
    cursor: pointer;

    td {
      height: 34px;
      background: #f9fafb;
      border-top: 1px solid #eaecf0;
      border-bottom: 1px solid #eaecf0;
      font-weight: 600;
      color: #344054;
    }

    .group-name {
      display: flex;
      align-items: center;
      gap: 8px;

      .anticon {
        font-size: 9px;
        width: 9px;
        color: #98a2b3;
      }

      .label {
        font-size: 12.5px;
        font-weight: 600;
        color: #1f2c3d;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .count {
        font-size: 11px;
        font-weight: 400;
        color: #98a2b3;
        background: #ffffff;
        border: 1px solid #eaecf0;
        border-radius: 999px;
        padding: 1px 7px;
      }
    }
  }

  .report-table tbody tr:not(.group):hover td {
    background: #f9fafb;
  }

  .report-table tr.without-work {
    td {
      background: #fef8f7;
    }

    td.name {
      box-shadow: inset 2px 0 0 #ed6e5d;
    }
  }

  .report-table td.name > div {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  /* Names line up with the category label above them rather than with the
     chevron: 9px of icon plus the 8px gap that follows it. */
  .report-table tbody tr:not(.group) td.name {
    padding-left: 27px;
  }

  .report-table .name-trigger {
    border: none;
    background: none;
    padding: 0;
    font-family: inherit;
    font-size: 12.5px;
    color: #1f2c3d;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: left;

    &:hover {
      color: #00a651;
      text-decoration: underline;
    }
  }

  .report-table .badge {
    flex: none;
    font-size: 10px;
    color: #51657a;
    background: #f2f4f7;
    border-radius: 4px;
    padding: 2px 6px;
    white-space: nowrap;

    &.danger {
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #c4483a;
      background: #fdeeeb;
    }
  }

  .report-table tfoot td {
    height: 42px;
    border-top: 2px solid #1f2c3d;
    border-bottom: none;
    font-size: 13px;
    font-weight: 600;
  }

  .footnote {
    margin: 0 18px 18px;
    font-size: 11.5px;
    color: #98a2b3;
    display: flex;
    align-items: center;
    gap: 6px;
  }
`;
