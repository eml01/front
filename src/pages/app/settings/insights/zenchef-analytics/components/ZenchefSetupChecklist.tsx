import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { Button, Spin, message } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useApplyZenchefSetup, useReloadActiveDepartment, useZenchefSetup } from '../hooks';

interface Props {
  className?: string;
  /** Accent color of the main button (the integration color in the install modal). */
  accent?: string;
  /** Render nothing once everything is set up (covers analytics page). */
  hideWhenConfigured?: boolean;
}

type StepState = 'done' | 'pending' | 'todo' | 'warning';

/**
 * What the department needs to staff from the Zenchef covers (unit, staff
 * forecast, staff brackets), with a one-click set-up and the manual steps.
 * Shown right after the Zenchef install and on the covers analytics.
 */
const ZenchefSetupChecklist: React.FC<Props> = ({ className, accent, hideWhenConfigured }) => {
  const { t } = useTranslation();
  const { setup, loading, isError } = useZenchefSetup();
  const { applySetup, isApplying } = useApplyZenchefSetup();
  const reloadActiveDepartment = useReloadActiveDepartment();
  const [showManual, setShowManual] = useState(false);
  const {
    state: { activeDepartment },
  } = useContext(AppContext);

  // Settings switched server side: reload the department so the planning uses them.
  const departmentStale =
    !!setup?.covers_unit &&
    !!setup?.staffing_from_covers &&
    ((activeDepartment?.scheduleParams?.staffing_insight_type ?? activeDepartment?.scheduleParams?.insight_type) !==
      'table_reservations' ||
      activeDepartment?.scheduleParams?.staff_quota_calculation_method !== 'insights_based');
  useEffect(() => {
    if (departmentStale) {
      reloadActiveDepartment();
    }
  }, [departmentStale, reloadActiveDepartment]);

  if (loading) {
    return <Spin />;
  }

  if (isError || !setup || (hideWhenConfigured && setup.configured)) {
    return null;
  }

  const bracketsState: StepState = setup.calibration_pending
    ? 'pending'
    : setup.calibration === 'unreliable'
    ? 'warning'
    : setup.covers_unit && setup.brackets > 0
    ? 'done'
    : 'todo';

  const steps: { key: string; state: StepState; label: string; detail?: string }[] = [
    {
      key: 'unit',
      state: setup.covers_unit ? 'done' : 'todo',
      label: t('ZENCHEF.SETUP.STEP_UNIT', {
        unit: t('SETTINGS.INSIGHTS.SETTINGS.STAFFING_UNIT.LABEL'),
        value: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.UNIT_TABLE'),
      }),
    },
    {
      key: 'forecast',
      state: setup.staffing_from_covers ? 'done' : 'todo',
      label: t('ZENCHEF.SETUP.STEP_FORECAST', {
        forecast: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.LABEL'),
        value: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.TABLES'),
      }),
    },
    {
      key: 'brackets',
      state: bracketsState,
      label: t('ZENCHEF.SETUP.STEP_BRACKETS', { brackets: t('SETTINGS.MENU.INSIGHTS.BALANCE_TURNOVER') }),
      detail:
        bracketsState === 'pending'
          ? setup.history_import
            ? t('ZENCHEF.SETUP.BRACKETS_PENDING', {
                done: setup.history_import.done,
                total: setup.history_import.total,
              })
            : t('ZENCHEF.SETUP.BRACKETS_PENDING_SHORT')
          : bracketsState === 'warning'
          ? t('ZENCHEF.SETUP.BRACKETS_UNRELIABLE', { brackets: t('SETTINGS.MENU.INSIGHTS.BALANCE_TURNOVER') })
          : undefined,
    },
  ];

  const everythingRequested = setup.covers_unit && setup.staffing_from_covers && bracketsState !== 'todo';

  const apply = () =>
    applySetup(undefined, {
      onSuccess: (status) => {
        message.success(
          status.result === 'applied'
            ? t('ZENCHEF.SETUP.APPLIED')
            : status.result === 'pending'
            ? t('ZENCHEF.SETUP.APPLIED_PENDING')
            : t('ZENCHEF.SETUP.APPLIED_UNRELIABLE'),
        );
      },
      onError: () => message.error(t('ZENCHEF.SETUP.APPLY_ERROR')),
    });

  const buttonStyle = accent ? { background: accent, borderColor: accent } : undefined;

  return (
    <div className={className}>
      <div className="zsc-title">{t('ZENCHEF.SETUP.TITLE')}</div>
      <p className="zsc-desc">{setup.configured ? t('ZENCHEF.SETUP.DONE_DESC') : t('ZENCHEF.SETUP.DESC')}</p>
      <ul className="zsc-steps">
        {steps.map((step) => (
          <li key={step.key} className={`zsc-step ${step.state}`}>
            <i
              className={
                step.state === 'done'
                  ? 'icon-ok'
                  : step.state === 'pending'
                  ? 'icon-clock'
                  : step.state === 'warning'
                  ? 'icon-attention'
                  : 'icon-check-empty'
              }
            />
            <div>
              <div>{step.label}</div>
              {step.detail && <div className="zsc-detail">{step.detail}</div>}
            </div>
          </li>
        ))}
      </ul>
      {!everythingRequested && (
        <div className="zsc-actions">
          <Button type="primary" loading={isApplying} style={buttonStyle} onClick={apply}>
            {t('ZENCHEF.SETUP.APPLY')}
          </Button>
          <Button type="text" onClick={() => setShowManual(!showManual)}>
            {t('ZENCHEF.SETUP.MANUAL')}
          </Button>
        </div>
      )}
      {!everythingRequested && <p className="zsc-hint">{t('ZENCHEF.SETUP.APPLY_HINT')}</p>}
      {showManual && (
        <ol className="zsc-manual">
          <li>
            {t('ZENCHEF.SETUP.MANUAL_1', {
              performance: t('SETTINGS.MENU.INSIGHTS.TITLE'),
              settings: t('SETTINGS.MENU.INSIGHTS.GENERAL_SETTINGS'),
              unit: t('SETTINGS.INSIGHTS.SETTINGS.STAFFING_UNIT.LABEL'),
              unitValue: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.UNIT_TABLE'),
              forecast: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.LABEL'),
              forecastValue: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.TABLES'),
            })}
          </li>
          <li>
            {t('ZENCHEF.SETUP.MANUAL_2', {
              performance: t('SETTINGS.MENU.INSIGHTS.TITLE'),
              zenchef: t('SETTINGS.MENU.INSIGHTS.TABLES'),
              apply: t('ZENCHEF.ANALYTICS.CALIB_APPLY'),
            })}
          </li>
        </ol>
      )}
    </div>
  );
};

const ZenchefSetupChecklistStyled = styled(ZenchefSetupChecklist)`
  text-align: left;
  width: 100%;

  .zsc-title {
    font-weight: 600;
    margin-bottom: 4px;
  }

  .zsc-desc,
  .zsc-hint,
  .zsc-detail {
    color: ${colors.grey};
  }

  .zsc-hint,
  .zsc-detail {
    font-size: 12px;
  }

  .zsc-steps {
    list-style: none;
    padding: 0;
    margin: 8px 0 12px;

    .zsc-step {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 6px;

      > i {
        width: 16px;
        margin-top: 2px;
      }

      &.done > i {
        color: ${colors.green};
      }

      &.pending > i {
        color: ${colors.bluePastel};
      }

      &.warning > i {
        color: ${colors.orange};
      }

      &.todo > i {
        color: ${colors.grey};
      }
    }
  }

  .zsc-actions {
    display: flex;
    gap: 8px;
    margin-bottom: 4px;
  }

  .zsc-manual {
    margin: 8px 0 0;
    padding-left: 18px;
  }
`;

export default ZenchefSetupChecklistStyled;
