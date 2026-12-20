import apiV3 from '@/api/v3';
import AiButton from '@/components/button-ai';
import { usePusher } from '@/components/PusherProvider';
import { onEvent } from '@/events/bus';
import { useAppState } from '@/hooks/use-app-state';
import CustomDatePicker from '@/pages/app/components/CustomDatePicker';
import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { formatPrice, handleError, hasFeature } from '@/utils';
import { DownOutlined, HistoryOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Dropdown, Menu, notification, Popconfirm } from 'antd';
import { Moment } from 'moment';
import moment from 'moment/moment';
import { Channel } from 'pusher-js';
import React, { FC, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { forceImportZeltyTurnover, TalanFileType } from '../api';
import { useForceImportOdooTurnover, useLightspeedImportLogs, useOdooStatus, useZeltyStatus } from '../hooks';
import CopyModal from './CopyModal';
import LightspeedLogsDrawer from './LightspeedLogsDrawer';
import TalanHistoryDrawer from './TalanHistoryDrawer';
import TalanImportModal from './TalanImportModal';

type HeaderProps = {
  startDate: Moment;
  onStartDateChange: (date: Moment) => void;
  sectionId: string | null;
  sectionsAllowed: boolean;
  /** Turnover grid: AI forecast, integration imports and copy (the V4 turnover tools); off for covers/events. */
  turnoverTools?: boolean;
};

const ODOO_IMPORT_TIMEOUT_MS = 60_000;

export const Header: FC<HeaderProps> = ({
  startDate,
  onStartDateChange,
  sectionId,
  sectionsAllowed,
  turnoverTools = true,
}) => {
  const { activeDepartmentId, activeDepartment } = useAppState();
  const {
    state: { features },
  } = useContext(AppContext);
  const { t } = useTranslation();
  const [copyModalVisible, setCopyModalVisible] = useState(false);
  const [logsDrawerVisible, setLogsDrawerVisible] = useState(false);
  const [talanModalVisible, setTalanModalVisible] = useState(false);
  const [talanFileType, setTalanFileType] = useState<TalanFileType>('budget_forecast');
  const [talanHistoryVisible, setTalanHistoryVisible] = useState(false);
  const talanInstalled = hasFeature(features, FeatureSlug.TALAN);
  const [autoGenerateLoading, setAutoGenerateLoading] = useState(false);
  const [insightsForecast, setInsightsForecast] = useState<any[]>([]);
  const [forceImporting, setForceImporting] = useState(false);
  const odooImportTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pusher = usePusher();
  const { installed: lightspeedInstalled } = useLightspeedImportLogs(activeDepartmentId);
  const { installed: odooInstalled } = useOdooStatus(activeDepartmentId);
  const { installed: zeltyInstalled } = useZeltyStatus(activeDepartmentId);

  useEffect(() => {
    getInsightsForecast();
  }, []);

  const getInsightsForecast = async () => {
    try {
      const { response }: any = await apiV3(`v3/ai/insights/forecast`);
      setInsightsForecast(response);
      if (response && response.length > 0) {
        setAutoGenerateLoading(true);
      }
    } catch (error) {
      handleError(error);
      setAutoGenerateLoading(false);
    }
  };

  useEffect(() => {
    let channel: Channel | null = null;

    if (pusher && activeDepartmentId) {
      channel = pusher.channel(`private-department-${activeDepartmentId}`);

      if (!channel) return;

      const callbacks = channel.callbacks;

      if (!callbacks.get('ai-insights-forecast-success')) {
        channel.bind('ai-insights-forecast-success', async (data: any) => {
          setAutoGenerateLoading(false);
          notification.open({
            message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.AI_TURNOVER_GENERATED'),
            type: 'success',
          });
          client.invalidateQueries({
            queryKey: [
              'get-daily-turnover',
              startDate.clone().startOf('month').format('YYYY-MM-DD'),
              startDate.clone().endOf('month').format('YYYY-MM-DD'),
              sectionId,
            ],
          });
        });
      }
      if (!callbacks.get('ai-insights-forecast-failed')) {
        channel.bind('ai-insights-forecast-failed', async (data: any) => {
          setAutoGenerateLoading(false);
          notification.open({
            message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.AI_TURNOVER_FAILED'),
            type: 'error',
          });
        });
      }
    }

    return () => {
      if (channel) {
        channel.unbind();
      }
    };
  }, [pusher, activeDepartmentId, startDate, sectionId]);

  /** Talan exports two reports; the button asks which one is being uploaded. */
  const openTalanImport = (talanFileType: TalanFileType) => {
    setTalanFileType(talanFileType);
    setTalanModalVisible(true);
  };

  const clearOdooImportTimeout = () => {
    if (odooImportTimeoutRef.current) {
      clearTimeout(odooImportTimeoutRef.current);
      odooImportTimeoutRef.current = null;
    }
  };

  const { forceImportOdoo } = useForceImportOdooTurnover(
    () => {
      notification.open({
        message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.FORCE_IMPORT.SUCCESS'),
        type: 'info',
      });
      clearOdooImportTimeout();
      odooImportTimeoutRef.current = setTimeout(() => {
        odooImportTimeoutRef.current = null;
        setForceImporting(false);
        notification.open({
          message: t('settings.insights.daily-turnover.force-import.odoo-timeout'),
          type: 'warning',
        });
      }, ODOO_IMPORT_TIMEOUT_MS);
    },
    (error) => {
      clearOdooImportTimeout();
      setForceImporting(false);
      if (error?.status === 403) {
        notification.open({
          message: t('settings.insights.daily-turnover.force-import.odoo-not-available'),
          type: 'error',
        });
      } else if (error?.status === 422) {
        notification.open({
          message: t('settings.insights.daily-turnover.force-import.odoo-invalid-date'),
          type: 'error',
        });
      } else {
        handleError(error);
      }
    },
  );

  useEffect(() => {
    return onEvent<{ date: string; value: number }>('odoo.turnoverImported', ({ value }) => {
      clearOdooImportTimeout();
      setForceImporting(false);
      notification.open({
        message: t('settings.insights.daily-turnover.force-import.odoo-imported', {
          value: formatPrice(value, activeDepartment),
        }),
        type: 'success',
      });
      client.invalidateQueries({ queryKey: ['get-daily-turnover'] });
    });
  }, [t, activeDepartment]);

  useEffect(() => {
    return () => clearOdooImportTimeout();
  }, []);

  const onForceImport = async () => {
    if (odooInstalled) {
      setForceImporting(true);
      forceImportOdoo(undefined);
      return;
    }

    try {
      setForceImporting(true);
      await forceImportZeltyTurnover(
        startDate.clone().startOf('month').format('YYYY-MM-DD'),
        startDate.clone().endOf('month').format('YYYY-MM-DD'),
      );
      notification.open({
        message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.FORCE_IMPORT.SUCCESS'),
        type: 'success',
      });
      client.invalidateQueries({
        queryKey: [
          'get-daily-turnover',
          startDate.clone().startOf('month').format('YYYY-MM-DD'),
          startDate.clone().endOf('month').format('YYYY-MM-DD'),
          sectionId,
        ],
      });
    } catch (error) {
      handleError(error);
    } finally {
      setForceImporting(false);
    }
  };

  const onAutoGenerate = async () => {
    try {
      setAutoGenerateLoading(true);
      await apiV3(`v3/ai/insights/forecast`, {
        method: 'POST',
        body: JSON.stringify({
          start: startDate.startOf('month').format('YYYY-MM-DD'),
          end: startDate.endOf('month').format('YYYY-MM-DD'),
          sectionId,
        }),
      });
      notification.open({
        message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.AI_TURNOVER_GENERATING'),
        type: 'info',
      });
    } catch (error) {
      setAutoGenerateLoading(false);
      handleError(error);
    }
  };

  return (
    <header>
      {turnoverTools && (
        <AiButton
          containerStyle={{
            position: 'absolute',
            left: 20,
          }}
          title={autoGenerateLoading ? t('GLOBAL.CALCULATING') : t('SETTINGS.INSIGHTS.DAILY_TURNOVER.AUTO_GENERATE')}
          onClick={onAutoGenerate}
          disabled={autoGenerateLoading || (sectionsAllowed && sectionId == null)}
        />
      )}
      <button onClick={() => onStartDateChange(moment(startDate).add(-1, 'month'))}>
        <i className="icon-angle-left" />
      </button>
      <CustomDatePicker
        picker="month"
        startDate={startDate}
        onDatePickerChange={(date) => onStartDateChange(date || moment().startOf('month'))}
      />
      <button onClick={() => onStartDateChange(moment(startDate).add(1, 'month'))}>
        <i className="icon-angle-right" />
      </button>
      {turnoverTools && (
        <div style={{ position: 'absolute', right: 20, display: 'flex', gap: 8 }}>
          {(odooInstalled || zeltyInstalled) && (
            <Popconfirm
              title={
                <span>
                  {odooInstalled
                    ? t('settings.insights.daily-turnover.force-import.odoo-confirm-title')
                    : t('SETTINGS.INSIGHTS.DAILY_TURNOVER.FORCE_IMPORT.CONFIRM_TITLE')}
                  <br />
                  <span style={{ fontWeight: 'normal' }}>
                    {odooInstalled
                      ? t('settings.insights.daily-turnover.force-import.odoo-confirm-text')
                      : t('SETTINGS.INSIGHTS.DAILY_TURNOVER.FORCE_IMPORT.CONFIRM_TEXT')}
                  </span>
                </span>
              }
              okText={t('GLOBAL.CONFIRM')}
              cancelText={t('GLOBAL.CANCEL')}
              onConfirm={onForceImport}
            >
              <Button
                icon={<ReloadOutlined />}
                loading={forceImporting}
                disabled={startDate.clone().startOf('month').isAfter(moment(), 'day')}
                title={
                  odooInstalled
                    ? t('settings.insights.daily-turnover.force-import.odoo-button')
                    : t('SETTINGS.INSIGHTS.DAILY_TURNOVER.FORCE_IMPORT.BUTTON')
                }
              />
            </Popconfirm>
          )}
          {talanInstalled && (
            <>
              <Dropdown
                disabled={sectionsAllowed && sectionId == null}
                trigger={['click']}
                overlay={
                  <Menu onClick={({ key }) => openTalanImport(key as TalanFileType)}>
                    <Menu.Item key="budget_forecast">
                      {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.IMPORT_MENU_BUDGET')}
                    </Menu.Item>
                    <Menu.Item key="real_turnover">
                      {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.IMPORT_MENU_REAL')}
                    </Menu.Item>
                  </Menu>
                }
              >
                <Button
                  type="primary"
                  icon={<UploadOutlined />}
                  disabled={sectionsAllowed && sectionId == null}
                  title={
                    sectionsAllowed && sectionId == null
                      ? t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.SELECT_SECTION_HINT')
                      : undefined
                  }
                >
                  {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.IMPORT_BUTTON')} <DownOutlined />
                </Button>
              </Dropdown>
              <Button
                icon={<HistoryOutlined />}
                title={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.HISTORY_BUTTON')}
                onClick={() => setTalanHistoryVisible(true)}
              />
            </>
          )}
          {lightspeedInstalled && (
            <Button onClick={() => setLogsDrawerVisible(true)}>
              {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.BUTTON')}
            </Button>
          )}
          <Button onClick={() => setCopyModalVisible(true)}>
            {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.COPY_LAST_MONTH')}
          </Button>
        </div>
      )}
      <CopyModal
        startDate={startDate}
        isVisible={copyModalVisible}
        onVisibilityChange={(newVisibility) => setCopyModalVisible(newVisibility)}
      />
      <LightspeedLogsDrawer visible={logsDrawerVisible} onClose={() => setLogsDrawerVisible(false)} />
      {talanInstalled && (
        <>
          <TalanImportModal
            key={talanFileType}
            isVisible={talanModalVisible}
            sectionId={sectionId}
            fileType={talanFileType}
            onVisibilityChange={(newVisibility) => setTalanModalVisible(newVisibility)}
            onImported={(periodStart) => {
              if (periodStart) {
                onStartDateChange(moment(periodStart).startOf('month'));
              }
            }}
          />
          <TalanHistoryDrawer visible={talanHistoryVisible} onClose={() => setTalanHistoryVisible(false)} />
        </>
      )}
    </header>
  );
};
