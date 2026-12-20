import AppContext from '@/pages/app/context';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { FileExcelOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Select, Tooltip } from 'antd';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { CategoryReportGranularity } from '../types';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

interface PeriodPickerFooterProps {
  granularity: CategoryReportGranularity;
  onPick: (anchor: Moment) => void;
}

/**
 * Shortcuts stay within the chosen unit: offering "last 4 weeks" while the
 * picker accepts a single week would hand back a period it cannot show.
 */
const PeriodPickerFooter: React.FC<PeriodPickerFooterProps> = ({ granularity, onPick }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  if (granularity === 'month') {
    return (
      <div>
        <Button onClick={() => onPick(moment())}>{t('GLOBAL.THIS_MONTH')}</Button>
        <Button onClick={() => onPick(moment().subtract(1, 'month'))}>{t('GLOBAL.LAST_MONTH')}</Button>
      </div>
    );
  }

  return (
    <div>
      <Button onClick={() => onPick(moment())}>{t('REPORTS.CATEGORY_REPORT.THIS_WEEK')}</Button>
      <Button onClick={() => onPick(moment().subtract(1, 'week'))}>
        {t('REPORTS.CONTROL_OF_SERVICES.WEEK-1')}
      </Button>
    </div>
  );
};

interface Props {
  className?: string;
  anchor: Moment;
  setAnchor: (anchor: Moment) => void;
  granularity: CategoryReportGranularity;
  setGranularity: (granularity: CategoryReportGranularity) => void;
  sectionId: string | null;
  setSectionId: React.Dispatch<React.SetStateAction<string | null>>;
  userCategoryId: string | null;
  setUserCategoryId: React.Dispatch<React.SetStateAction<string | null>>;
  includeWithoutWork: boolean;
  setIncludeWithoutWork: React.Dispatch<React.SetStateAction<boolean>>;
  decimals: boolean;
  setDecimals: React.Dispatch<React.SetStateAction<boolean>>;
  freshnessLabel: string | null;
  isStale: boolean;
  scopeLabel: string;
  isRecalculating: boolean;
  onRecalculate: () => void;
  isExporting: boolean;
  onExport: () => void;
}

const Header: React.FC<Props> = ({
  className,
  anchor,
  setAnchor,
  granularity,
  setGranularity,
  sectionId,
  setSectionId,
  userCategoryId,
  setUserCategoryId,
  includeWithoutWork,
  setIncludeWithoutWork,
  decimals,
  setDecimals,
  freshnessLabel,
  isStale,
  scopeLabel,
  isRecalculating,
  onRecalculate,
  isExporting,
  onExport,
}) => {
  const {
    state: { activeSection, loadingUserCategories, userCategories, sections, features },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });

  // A globally active section already scopes the whole app, so offering the
  // filter again would only let the user contradict it.
  const isSectionEnabled = !activeSection && hasFeature(features, FeatureSlug.SECTIONS) && !!sections?.length;

  /**
   * The field states the period in full rather than antd's raw "2026-35e":
   * a week spells out its number and its bounds, a month its name and year.
   */
  const formatPeriod = (value: Moment): string => {
    if (granularity === 'month') {
      const month = value.format('MMMM YYYY');

      return month.charAt(0).toUpperCase() + month.slice(1);
    }

    return t('REPORTS.CATEGORY_REPORT.WEEK_LABEL', {
      week: value.isoWeek(),
      from: value.clone().startOf('week').format('L'),
      to: value.clone().endOf('week').format('L'),
    });
  };

  return (
    <header className={className}>
      <div className="title-row">
        <div className="identity">
          <h2>{t('REPORTS.CATEGORY_REPORT.TITLE')}</h2>
          {freshnessLabel && (
            <div className="freshness">
              <span className={`dot ${isStale ? 'stale' : 'fresh'}`} />
              <span className={isStale ? 'stale-text' : ''}>{freshnessLabel}</span>
              {scopeLabel && (
                <React.Fragment>
                  <span className="sep">·</span>
                  <span className="scope">{scopeLabel}</span>
                </React.Fragment>
              )}
            </div>
          )}
        </div>

        <div className="actions">
          <Tooltip title={t('REPORTS.CATEGORY_REPORT.RECALCULATE_HELP')}>
            <Button
              className={`recalculate${isRecalculating ? ' is-running' : ''}`}
              icon={<ReloadOutlined spin={isRecalculating} />}
              onClick={isRecalculating ? undefined : onRecalculate}
            >
              {isRecalculating ? t('REPORTS.CATEGORY_REPORT.RECALCULATING') : t('REPORTS.CATEGORY_REPORT.RECALCULATE')}
            </Button>
          </Tooltip>
          <Button className="export" icon={<FileExcelOutlined />} loading={isExporting} onClick={onExport}>
            {t('GLOBAL.EXPORT')}
          </Button>
        </div>
      </div>

      <div className="filters">
        <Select
          className="select-granularity"
          getPopupContainer={(trigger) => trigger}
          value={granularity}
          onChange={(v) => setGranularity(v as CategoryReportGranularity)}
        >
          <Option value={'week'}>{t('REPORTS.CATEGORY_REPORT.GRANULARITY.WEEK')}</Option>
          <Option value={'month'}>{t('REPORTS.CATEGORY_REPORT.GRANULARITY.MONTH')}</Option>
        </Select>

        <DatePicker
          className="period-picker"
          allowClear={false}
          getPopupContainer={(trigger) => trigger}
          picker={granularity}
          value={anchor}
          format={formatPeriod}
          onChange={(value) => value && setAnchor(value)}
          renderExtraFooter={() => <PeriodPickerFooter granularity={granularity} onPick={setAnchor} />}
        />

        {isSectionEnabled && (
          <Select
            className="select-section"
            getPopupContainer={(trigger) => trigger}
            allowClear
            placeholder={t('GLOBAL.SECTION')}
            value={sectionId || undefined}
            onChange={(v) => setSectionId(v ? `${v}` : null)}
          >
            {sections?.map((section) => (
              <Option key={`section_${section.id}`} value={section.id!}>
                {section.name}
              </Option>
            ))}
          </Select>
        )}

        <Select
          className="select-user-categories"
          getPopupContainer={(trigger) => trigger}
          showSearch
          allowClear
          optionFilterProp="children"
          placeholder={t('REPORTS.CATEGORY_REPORT.CATEGORY')}
          loading={loadingUserCategories}
          disabled={loadingUserCategories}
          value={userCategoryId || undefined}
          onChange={(v) => setUserCategoryId(v ? `${v}` : null)}
          filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
        >
          {userCategories
            ?.filter((x) => x.active)
            .map((userCategory) => (
              <Option key={`userCategory_${userCategory.id}`} value={userCategory.id!}>
                {userCategory.name}
              </Option>
            ))}
        </Select>

        <span className="divider" />

        <button
          type="button"
          className={`toggle ${includeWithoutWork ? 'on' : ''}`}
          onClick={() => setIncludeWithoutWork((v) => !v)}
        >
          <span className="track">
            <span className="knob" />
          </span>
          <span>{t('REPORTS.CATEGORY_REPORT.WITHOUT_WORK')}</span>
        </button>

        <button type="button" className={`toggle ${decimals ? 'on' : ''}`} onClick={() => setDecimals((v) => !v)}>
          <span className="track">
            <span className="knob" />
          </span>
          <span>{t('REPORTS.CATEGORY_REPORT.DECIMALS')}</span>
        </button>
      </div>
    </header>
  );
};

/**
 * `TableView` lays its direct `> header` out as a space-between flex row, which
 * would put the title and the filters side by side. The doubled class raises
 * this rule's specificity above it so the two bands stack as designed.
 */
export default styled(Header)`
  && {
    display: block;
    padding: 16px 18px 0;
  }

  .title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;

    h2 {
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.01em;
      line-height: 1.2;
      margin: 0;
    }
  }

  .identity {
    min-width: 0;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;

    .ant-btn {
      display: inline-flex;
      align-items: center;
      height: 34px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
    }

    /* Two different acts, told apart at a glance: recalculating touches the
       data, exporting only reads it. */
    .recalculate:not(.is-running) {
      background: #3f8cd6;
      border-color: #3f8cd6;
      color: #ffffff;

      .anticon {
        color: #ffffff;
      }

      &:hover,
      &:focus {
        background: #2f7ac0;
        border-color: #2f7ac0;
        color: #ffffff;
      }
    }

    /* A running rebuild carries its own class rather than the disabled
       attribute: antd greys a disabled label without touching the background,
       which left the text blue on blue. The click is blocked in the handler
       instead, so nothing here depends on winning a cascade fight. */
    .recalculate.is-running,
    .recalculate.is-running:hover,
    .recalculate.is-running:focus {
      background: #eaf2fb;
      border-color: #bcd6f0;
      color: #1f5f9e;
      cursor: default;

      .anticon {
        color: #1f5f9e;
      }
    }

    .export:not([disabled]) {
      background: #00a651;
      border-color: #00a651;
      color: #ffffff;

      .anticon {
        color: #ffffff;
      }

      &:hover,
      &:focus {
        background: #008a43;
        border-color: #008a43;
        color: #ffffff;
      }
    }
  }

  .freshness {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 7px;
    font-size: 12px;
    color: #51657a;
    white-space: nowrap;

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      flex: none;

      &.fresh {
        background: #00a651;
      }

      &.stale {
        background: #f59e5c;
      }
    }

    .stale-text {
      color: #b4763a;
    }

    .sep {
      color: #d0d5dd;
    }

    .scope {
      color: #98a2b3;
    }
  }

  .filters {
    margin-top: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;

    .ant-picker {
      height: 34px;
      border-radius: 8px;
    }

    .period-picker {
      min-width: 268px;
    }

    .ant-picker-footer {
      display: block;

      .ant-picker-footer-extra button {
        margin-right: 5px;
      }
    }

    /* Every control on this row stands 34px tall, antd's default being 32. */
    .ant-select .ant-select-selector {
      height: 34px;
      border-radius: 8px;
      display: flex;
      align-items: center;
    }

    .ant-select {
      min-width: 168px;
    }

    .select-granularity {
      min-width: 116px;
    }

    .divider {
      width: 1px;
      height: 22px;
      background: #eaecf0;
      margin: 0 2px;
    }
  }

  .segmented {
    display: inline-flex;
    padding: 3px;
    background: #f2f4f7;
    border-radius: 9px;
    gap: 2px;
    flex: none;

    button {
      height: 28px;
      padding: 0 13px;
      border-radius: 7px;
      border: none;
      font-family: inherit;
      font-size: 12.5px;
      cursor: pointer;
      background: transparent;
      color: #51657a;

      &.on {
        background: #ffffff;
        color: #1f2c3d;
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(31, 44, 61, 0.1);
      }
    }
  }

  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 12px 0 10px;
    border-radius: 8px;
    border: 1px solid #d0d5dd;
    background: #ffffff;
    color: #51657a;
    font-family: inherit;
    font-size: 13px;
    cursor: pointer;
    flex: none;

    .track {
      width: 26px;
      height: 15px;
      border-radius: 999px;
      background: #d0d5dd;
      position: relative;
      display: inline-block;
      transition: background 160ms ease;
      flex: none;
    }

    .knob {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 11px;
      height: 11px;
      border-radius: 999px;
      background: #ffffff;
      transition: left 160ms ease;
    }

    &.on {
      border-color: #00a651;
      background: #f4fbf7;
      color: #006b35;
      font-weight: 500;

      .track {
        background: #00a651;
      }

      .knob {
        left: 13px;
      }
    }
  }
`;
