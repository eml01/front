import apiV3 from '@/api/v3';
import AppContext from '@/pages/app/context';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import {
  ForecastMethod,
  ForecastSettings,
  UpdateForecastSettingsPayload,
} from '@/types/insights/forecast-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { getWindowSize, handleError, hasFeature } from '@/utils';
import { Button, Form, InputNumber, message, Select, Slider, Switch, TimePicker } from 'antd';
import { SelectValue } from 'antd/es/select';
import moment from 'moment';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import 'react-phone-input-2/lib/style.css';
import SettingsForm from '../../components/SettingsForm';
import { useUpdateZenchefSettings, useZenchefStatus } from '../zenchef-analytics/hooks';
import { client } from '@/ReactQueryProvider';
import { InsightUnit, useInsightSources, useUpdateStaffingUnit } from '../sources';
import { useInsightSettingsUpdate } from './hooks';

const { Option } = Select;
/**
 * Performance settings, one page per scope: `general` (which unit is used
 * where), `turnover` (Paramètres CA: import, productivity, forecast) and
 * `reservations` (Paramètres réservations). Every page holds the whole form
 * (other scopes' sections are hidden, still mounted) so saving one never
 * resets the others.
 */
export type InsightSettingsScope = 'general' | 'turnover' | 'reservations';

interface Props {
  className?: string;
  scope: InsightSettingsScope;
  currentSettings?: IDepartmentSettings;
  refreshDepartments: () => void;
}

type ForecastFormValues = {
  method: ForecastMethod;
  holidays_impact: number;
  school_holidays_impact: number;
  school_holiday_region: string | null;
  weather_enabled: boolean;
  weather_high_temp_impact: number;
  weather_low_temp_impact: number;
  weather_heavy_rain_impact: number;
  trend_correction: number;
};

const DEFAULT_FORECAST_FORM_VALUES: ForecastFormValues = {
  method: 'WMA',
  holidays_impact: 0,
  school_holidays_impact: 0,
  school_holiday_region: null,
  weather_enabled: false,
  weather_high_temp_impact: 0,
  weather_low_temp_impact: 0,
  weather_heavy_rain_impact: 0,
  trend_correction: 0,
};

const SCHOOL_HOLIDAY_REGIONS = [
  'Flandre',
  'Wallonie',
  'Bruxelles',
  'Zone A',
  'Zone B',
  'Zone C',
  'Luxembourg',
] as const;

const FORECAST_METHOD_OPTIONS: { value: ForecastMethod; label: string }[] = [
  {
    value: 'TMA28',
    label: 'SETTINGS.INSIGHTS.FORECAST.METHODS.TMA28.LABEL',
  },
  {
    value: 'WMA',
    label: 'SETTINGS.INSIGHTS.FORECAST.METHODS.WMA.LABEL',
  },
  {
    value: 'HOLTWINTERS',
    label: 'SETTINGS.INSIGHTS.FORECAST.METHODS.HOLTWINTERS.LABEL',
  },
];

const staffQuotaUnitTranslation = {
  ca: 'SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.TURNOVER',
  table_reservations: 'SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.TABLES',
  number_of_events: 'SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.EVENTS',
};

const scopeTitles: Record<InsightSettingsScope, string> = {
  general: 'SETTINGS.MENU.INSIGHTS.GENERAL_SETTINGS',
  turnover: 'SETTINGS.MENU.INSIGHTS.TURNOVER_SETTINGS',
  reservations: 'SETTINGS.MENU.INSIGHTS.RESERVATION_SETTINGS',
};

/**
 * Units offered for productivity / staffing. "Nombre d'événements" (no feeder,
 * unused) is only kept for a department already set to it.
 */
const unitOptions = (t: (key: string) => string, current: (string | undefined)[]) => [
  { value: 'ca', label: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.UNIT_TURNOVER') },
  { value: 'table_reservations', label: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.UNIT_TABLE') },
  ...(current.includes('number_of_events')
    ? [{ value: 'number_of_events', label: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.UNIT_EVENT') }]
    : []),
];

const InsightSettings: React.FC<Props> = ({ className, scope, currentSettings, refreshDepartments }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { features, featuresContext, activeDepartmentId },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [typeSelected, setTypeSelected] = useState<SelectValue | null>(null);
  const [windowSize, setWindowSize] = useState(getWindowSize());
  const [checked, setChecked] = useState<(string | null)[]>([]);
  const [forecastLoading, setForecastLoading] = useState<boolean>(false);
  const [forecastSaving, setForecastSaving] = useState<boolean>(false);
  const [forecastError, setForecastError] = useState<boolean>(false);
  const [initialForecastValues, setInitialForecastValues] = useState<ForecastFormValues>(DEFAULT_FORECAST_FORM_VALUES);

  const { updateSettings, isLoading } = useInsightSettingsUpdate();
  const { mealMinutes } = useZenchefStatus(activeDepartmentId);
  const { saveSettings: saveZenchefSettings } = useUpdateZenchefSettings();
  const { sources } = useInsightSources(activeDepartmentId);
  const { saveStaffingUnit } = useUpdateStaffingUnit();
  const usedUnits = [currentSettings?.general?.insight_type, sources?.staffing_insight_type];
  // Forecast settings of the page: the covers ones on Paramètres réservations, else the turnover ones
  const forecastType = scope === 'reservations' ? 'table_reservations' : 'ca';
  const staffingUnit = (Form.useWatch(['general', 'staffing_insight_type'], form) ??
    sources?.staffing_insight_type ??
    'ca') as InsightUnit;
  const weatherEnabled = Form.useWatch(['forecast', 'weather_enabled'], form) ?? false;
  const schoolHolidayImpact = Form.useWatch(['forecast', 'school_holidays_impact'], form) ?? 0;

  const updateForm = (c: any, e: any, name: any) => {
    setChecked(c ? [...checked, name] : checked.filter((el) => el != name));
  };

  useEffect(() => {
    const handleResize = () => {
      setWindowSize(getWindowSize());
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  useEffect(() => {
    if (sources) {
      form.setFieldsValue({ general: { staffing_insight_type: sources.staffing_insight_type } });
    }
  }, [sources?.staffing_insight_type, form]);

  const fetchForecastSettings = useCallback(async () => {
    if (!activeDepartmentId) {
      setForecastError(false);
      setInitialForecastValues(DEFAULT_FORECAST_FORM_VALUES);
      form.setFieldsValue({ forecast: DEFAULT_FORECAST_FORM_VALUES });
      return;
    }

    setForecastLoading(true);
    setForecastError(false);
    try {
      const { response } = await apiV3<ForecastSettings>(
        `v3/forecast-settings?department_id=${activeDepartmentId}&type=${forecastType}`,
      );

      const nextValues: ForecastFormValues = {
        method: (response.method as ForecastMethod) ?? DEFAULT_FORECAST_FORM_VALUES.method,
        holidays_impact:
          typeof response.holidays_impact === 'number'
            ? response.holidays_impact
            : DEFAULT_FORECAST_FORM_VALUES.holidays_impact,
        school_holidays_impact:
          typeof response.school_holidays_impact === 'number'
            ? response.school_holidays_impact
            : DEFAULT_FORECAST_FORM_VALUES.school_holidays_impact,
        school_holiday_region:
          response.school_holiday_region !== undefined
            ? response.school_holiday_region
            : DEFAULT_FORECAST_FORM_VALUES.school_holiday_region,
        weather_enabled:
          typeof response.weather_enabled === 'boolean'
            ? response.weather_enabled
            : DEFAULT_FORECAST_FORM_VALUES.weather_enabled,
        weather_high_temp_impact:
          typeof response.weather_high_temp_impact === 'number'
            ? response.weather_high_temp_impact
            : DEFAULT_FORECAST_FORM_VALUES.weather_high_temp_impact,
        weather_low_temp_impact:
          typeof response.weather_low_temp_impact === 'number'
            ? response.weather_low_temp_impact
            : DEFAULT_FORECAST_FORM_VALUES.weather_low_temp_impact,
        weather_heavy_rain_impact:
          typeof response.weather_heavy_rain_impact === 'number'
            ? response.weather_heavy_rain_impact
            : DEFAULT_FORECAST_FORM_VALUES.weather_heavy_rain_impact,
        trend_correction:
          typeof response.trend_correction === 'number'
            ? response.trend_correction
            : DEFAULT_FORECAST_FORM_VALUES.trend_correction,
      };

      setInitialForecastValues(nextValues);
      form.setFieldsValue({ forecast: nextValues });
    } catch (error) {
      setForecastError(true);
      handleError(error);
    } finally {
      setForecastLoading(false);
    }
  }, [activeDepartmentId, form, forecastType]);

  useEffect(() => {
    fetchForecastSettings();
  }, [fetchForecastSettings]);

  useEffect(() => {
    if (mealMinutes !== undefined) {
      form.setFieldsValue({ covers: { meal_minutes: mealMinutes } });
    }
  }, [mealMinutes, form]);

  useEffect(() => {
    if (schoolHolidayImpact === 0) {
      const currentRegion = form.getFieldValue(['forecast', 'school_holiday_region']);
      if (currentRegion) {
        form.setFieldsValue({
          forecast: {
            ...form.getFieldValue('forecast'),
            school_holiday_region: null,
          },
        });
      }
    }
  }, [schoolHolidayImpact, form]);

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    if (currentSettings) {
      setChecked([
        ...checked,
        ...Object.entries(currentSettings.general!).map(([key, value]: any) =>
          value == true || (value !== undefined && value > 1) ? key : null,
        ),
        ...Object.entries(currentSettings.schedule!).map(([key, value]: any) =>
          value == true || (value !== undefined && value > 1) ? key : null,
        ),
        ...Object.entries(currentSettings.insights!).map(([key, value]: any) =>
          value == true || (value !== undefined && value > 1) ? key : null,
        ),
      ]);
    }
    let fieldsValue: any = {};
    if (currentSettings) {
      const _importTurnoverStartTime = currentSettings.general?.import_turnover_start_time;
      const _importTurnoverEndTime = currentSettings.general?.import_turnover_end_time;
      fieldsValue = {
        ...currentSettings,
        general: {
          ...currentSettings.general,
          import_turnover_start_time: _importTurnoverStartTime
            ? moment(`1970-01-01T${_importTurnoverStartTime}`)
            : undefined,
          import_turnover_end_time: _importTurnoverEndTime
            ? moment(`1970-01-01T${_importTurnoverEndTime}`)
            : undefined,
        },
      };
    }
    if (currentSettings?.insights?.productivity_calculation_type) {
      setTypeSelected(currentSettings?.insights?.productivity_calculation_type);
    }
    form.setFieldsValue(fieldsValue);
    form.setFieldsValue({ forecast: initialForecastValues });
    if (mealMinutes !== undefined) {
      form.setFieldsValue({ covers: { meal_minutes: mealMinutes } });
    }
    if (sources) {
      form.setFieldsValue({ general: { staffing_insight_type: sources.staffing_insight_type } });
    }
  };

  const onFinish = async (values: any) => {
    // Hidden fields may be unmounted: fall back on their stored value.
    const stored = form.getFieldsValue(true);
    const general = { ...stored.general, ...values.general };
    const insights = { ...stored.insights, ...values.insights };
    const schedule = { ...stored.schedule, ...values.schedule };
    const mealMinutesValue = form.getFieldValue(['covers', 'meal_minutes']);
    const staffingValue = general.staffing_insight_type as InsightUnit | undefined;
    const forecastValues: ForecastFormValues = {
      ...initialForecastValues,
      ...(values.forecast ?? {}),
    };

    const forecastPayload: UpdateForecastSettingsPayload = {
      method: forecastValues.method,
      holidays_impact: Number(forecastValues.holidays_impact ?? 0),
      school_holidays_impact: Number(forecastValues.school_holidays_impact ?? 0),
      school_holiday_region:
        Number(forecastValues.school_holidays_impact ?? 0) === 0 ? null : forecastValues.school_holiday_region ?? null,
      weather_enabled: Boolean(forecastValues.weather_enabled),
      weather_high_temp_impact: Number(forecastValues.weather_high_temp_impact ?? 0),
      weather_low_temp_impact: Number(forecastValues.weather_low_temp_impact ?? 0),
      weather_heavy_rain_impact: Number(forecastValues.weather_heavy_rain_impact ?? 0),
      trend_correction: Number(forecastValues.trend_correction ?? 0),
    };

    setForecastSaving(true);
    try {
      await Promise.all([
        updateSettings({
          enableTurnover: general.enable_turnover,
          importTurnoverVatExcluded: general.import_turnover_vat_excluded,
          importTurnoverStartTime: general.import_turnover_start_time
            ? general.import_turnover_start_time.format('HH:mm')
            : null,
          importTurnoverEndTime: general.import_turnover_end_time
            ? general.import_turnover_end_time.format('HH:mm')
            : null,
          productivityBySectionEnabled: general.turnover_per_section,
          insightsType: general.insight_type,
          useProductivityIndexEnabled: insights.productivity_clocking,
          staffQuotaCalculationMethod: general.staff_quota_calculation_method,
          productivityCalculation: {
            method: insights.productivity_calculation_type,
            startValue: insights.productivity_start_value,
            coefficient: insights.coefficient,
            provisionalEnabled: schedule.enable_provisional,
          },
        }),
        scope !== 'general' && activeDepartmentId
          ? apiV3(`v3/forecast-settings/${activeDepartmentId}?type=${forecastType}`, {
              method: 'PUT',
              body: JSON.stringify(forecastPayload),
            })
          : Promise.resolve(),
        scope === 'reservations' && typeof mealMinutesValue === 'number' && mealMinutesValue !== mealMinutes
          ? saveZenchefSettings(mealMinutesValue)
          : Promise.resolve(),
        scope === 'general' && staffingValue && staffingValue !== sources?.staffing_insight_type
          ? saveStaffingUnit(staffingValue)
          : Promise.resolve(),
      ]);
      client.invalidateQueries({ queryKey: ['insight-sources'] });

      setInitialForecastValues({
        method: forecastPayload.method,
        holidays_impact: forecastPayload.holidays_impact,
        school_holidays_impact: forecastPayload.school_holidays_impact,
        school_holiday_region: forecastPayload.school_holiday_region,
        weather_enabled: forecastPayload.weather_enabled,
        weather_high_temp_impact: forecastPayload.weather_high_temp_impact,
        weather_low_temp_impact: forecastPayload.weather_low_temp_impact,
        weather_heavy_rain_impact: forecastPayload.weather_heavy_rain_impact,
        trend_correction: forecastPayload.trend_correction,
      });
      setFormHasChanged(false);
      refreshDepartments();
      message.success(t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.SAVE_SUCCESS'));
    } catch (error) {
      handleError(error);
      message.error(t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.SAVE_ERROR'));
    } finally {
      setForecastSaving(false);
    }
  };

  const onProductivityTypeChange = (value: SelectValue) => {
    setTypeSelected(value);
  };

  const performance = hasFeature(features, FeatureSlug.PERFORMANCE);
  const elements = [
    { title: t('GLOBAL.GENERAL'), visible: scope === 'general' && performance },
    { title: t('SETTINGS.INSIGHTS.SETTINGS.TITLES.TURNOVER_IMPORT'), visible: scope === 'turnover' },
    { title: t('SETTINGS.INSIGHTS.SETTINGS.TITLES.PRODUCTIVITY'), visible: scope === 'turnover' && performance },
    { title: t('SETTINGS.INSIGHTS.SETTINGS.TITLES.RESERVATIONS'), visible: scope === 'reservations' },
    // Same forecast engine and settings for the turnover and the covers, tuned apart (type)
    { title: t('SETTINGS.INSIGHTS.FORECAST.SECTIONS.METHOD'), visible: scope !== 'general' },
    { title: t('SETTINGS.INSIGHTS.FORECAST.SECTIONS.EXTERNAL_FACTORS'), visible: scope !== 'general' },
    { title: t('SETTINGS.INSIGHTS.FORECAST.SECTIONS.ADJUSTMENTS'), visible: scope !== 'general' },
  ];

  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.PRODUCTIVITY_UNIT.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.PRODUCTIVITY_UNIT.DESCRIPTION'),
          name: ['general', 'insight_type'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Select
              defaultValue={currentSettings?.general?.insight_type || 'ca'}
              dropdownMatchSelectWidth={false}
              options={unitOptions(t, usedUnits)}
            />
          ),
          show: true,
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.STAFFING_UNIT.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.STAFFING_UNIT.DESCRIPTION'),
          name: ['general', 'staffing_insight_type'],
          style: { margin: 0 },
          element: <Select dropdownMatchSelectWidth={false} options={unitOptions(t, usedUnits)} />,
          show: true,
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.DESCRIPTION'),
          name: ['general', 'staff_quota_calculation_method'],
          style: { margin: 0 },
          element: (
            <Select
              defaultValue={currentSettings?.general?.staff_quota_calculation_method}
              dropdownMatchSelectWidth={false}
              options={[
                {
                  value: 'insights_based',
                  label: t(staffQuotaUnitTranslation[staffingUnit]),
                },
                {
                  value: 'manual',
                  label: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.MANUAL'),
                },
                {
                  value: 'disabled',
                  label: t('SETTINGS.INSIGHTS.SETTINGS.STAFF_CALCULATION_METHOD.PROVISIONAL_STAFF'),
                },
              ]}
            />
          ),
          show: true,
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.SECTION_TITLE'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.UNIT.SECTION_DESCRIPTION'),
          name: ['general', 'turnover_per_section'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.general?.productivity_by_section_enabled} />,
          show: hasFeature(features, FeatureSlug.SECTIONS),
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.TURNOVER_RECORDING.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.TURNOVER_RECORDING.DESCRIPTION'),
          name: ['general', 'enable_turnover'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Switch
              defaultChecked={currentSettings?.general?.enable_turnover}
              onChange={(checked, e) => updateForm(checked, e, 'enable_turnover')}
            />
          ),
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_VAT_EXCLUDED.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_VAT_EXCLUDED.DESCRIPTION'),
          name: ['general', 'import_turnover_vat_excluded'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.general?.import_turnover_vat_excluded} />,
          show: true,
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_START_TIME.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_START_TIME.DESCRIPTION'),
          name: ['general', 'import_turnover_start_time'],
          style: { margin: 0 },
          element: <TimePicker format="HH:mm" minuteStep={15} style={{ width: 130 }} allowClear />,
          show: true,
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_END_TIME.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.IMPORT_TURNOVER_END_TIME.DESCRIPTION'),
          name: ['general', 'import_turnover_end_time'],
          style: { margin: 0 },
          element: <TimePicker format="HH:mm" minuteStep={15} style={{ width: 130 }} allowClear />,
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.ENABLE_PRODUCTIVITY.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.ENABLE_PRODUCTIVITY.DESCRIPTION'),
          name: ['schedule', 'enable_provisional'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Switch
              defaultChecked={currentSettings?.schedule?.enable_provisional}
              onChange={(checked, e) => updateForm(checked, e, 'enable_provisional')}
            />
          ),
          show: true,
        },
        {
          label: '',
          description: '',
          rowStyle: { marginTop: 10 },
          style: { margin: 0 },
          element: (
            <div
              style={{
                display: 'flex',
                alignItems: windowSize.innerWidth > 900 ? 'center' : 'flex-start',
                flexDirection: windowSize.innerWidth > 900 ? 'row' : 'column',
                gap: 15,
              }}
            >
              <Form.Item
                style={{ margin: 0, width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}
                label={t('SETTINGS.INSIGHTS.PRODUCTIVITY_CALCULATION_TYPE')}
                name={['insights', 'productivity_calculation_type']}
              >
                <Select
                  getPopupContainer={(trigger) => trigger.parentNode}
                  style={{ width: windowSize.innerWidth > 900 ? 300 : '100%' }}
                  onChange={onProductivityTypeChange}
                >
                  <Option value="HOURS_WORKED">{t('SETTINGS.INSIGHTS.TURNOVER_VS_HOURS_WORKED')}</Option>
                  <Option value="STAFF_COSTS">{t('SETTINGS.INSIGHTS.TURNOVER_VS_STAFF_COSTS')}</Option>
                </Select>
              </Form.Item>
              <Form.Item
                name={['insights', 'productivity_start_value']}
                label={
                  typeSelected && typeSelected == 'STAFF_COSTS' ? t('INSIGHTS.COST_TO_ADD') : t('INSIGHTS.HOURS_TO_ADD')
                }
                style={{ margin: 0, width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}
              >
                <InputNumber
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  style={{ width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}
                />
              </Form.Item>
              <Form.Item
                name={['insights', 'coefficient']}
                label={t('GLOBAL.COEFFICIENT')}
                style={{ margin: 0, width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}
              >
                <InputNumber
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  style={{ width: windowSize.innerWidth > 900 ? 'auto' : '100%' }}
                />
              </Form.Item>
            </div>
          ),
          elementBelow: true,
          show: checked.includes('enable_provisional'),
        },
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.USE_CLOCKING_DETAILS.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.USE_CLOCKING_DETAILS.DESCRIPTION'),
          name: ['insights', 'productivity_clocking'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.insights?.productivity_clocking} />,
          show: hasFeature(features, FeatureSlug.CLOCKING) && checked.includes('enable_provisional'),
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.SETTINGS.MEAL_DURATION.LABEL'),
          description: t('SETTINGS.INSIGHTS.SETTINGS.MEAL_DURATION.DESCRIPTION'),
          name: ['covers', 'meal_minutes'],
          style: { margin: 0 },
          element: <InputNumber min={15} max={360} step={15} addonAfter="min" style={{ width: 130 }} />,
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: !activeDepartmentId
            ? t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.NO_DEPARTMENT_TITLE')
            : forecastError
            ? t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.LOAD_ERROR_TITLE')
            : t('SETTINGS.INSIGHTS.FORECAST.FIELDS.METHOD.LABEL'),
          description: !activeDepartmentId
            ? t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.NO_DEPARTMENT_SUBTITLE')
            : forecastError
            ? t('SETTINGS.INSIGHTS.FORECAST.MESSAGES.LOAD_ERROR_SUBTITLE')
            : t('SETTINGS.INSIGHTS.FORECAST.FIELDS.METHOD.TOOLTIP'),
          element: forecastError ? (
            <Button onClick={fetchForecastSettings} type="primary">
              {t('GLOBAL.RETRY')}
            </Button>
          ) : (
            <Select
              placeholder={t('SETTINGS.INSIGHTS.FORECAST.FIELDS.METHOD.LABEL')}
              disabled={forecastLoading || forecastSaving}
            >
              {FORECAST_METHOD_OPTIONS.map(({ value, label }) => (
                <Option key={value} value={value}>
                  <div>
                    <strong>{t(label)}</strong>
                  </div>
                </Option>
              ))}
            </Select>
          ),
          name: ['forecast', 'method'],
          rules:
            forecastError || !activeDepartmentId
              ? undefined
              : [{ required: true, message: t('SETTINGS.INSIGHTS.FORECAST.VALIDATION.METHOD_REQUIRED') }],
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.HOLIDAYS_IMPACT.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.HOLIDAYS_IMPACT.TOOLTIP'),
          name: ['forecast', 'holidays_impact'],
          element: (
            <PercentageField
              min={-100}
              max={100}
              disabled={forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId,
        },
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.SCHOOL_HOLIDAYS_IMPACT.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.SCHOOL_HOLIDAYS_IMPACT.TOOLTIP'),
          name: ['forecast', 'school_holidays_impact'],
          element: (
            <PercentageField
              min={-100}
              max={100}
              disabled={forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId,
        },
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.SCHOOL_HOLIDAY_REGION.LABEL'),
          name: ['forecast', 'school_holiday_region'],
          element: (
            <Select
              placeholder={t('SETTINGS.INSIGHTS.FORECAST.FIELDS.SCHOOL_HOLIDAY_REGION.PLACEHOLDER')}
              disabled={
                schoolHolidayImpact === 0 || forecastLoading || forecastSaving || !activeDepartmentId || forecastError
              }
            >
              {SCHOOL_HOLIDAY_REGIONS.map((region) => (
                <Option key={region} value={region}>
                  {t(`SETTINGS.INSIGHTS.FORECAST.FIELDS.SCHOOL_HOLIDAY_REGION.OPTIONS.${region}`)}
                </Option>
              ))}
            </Select>
          ),
          rules: [
            () => ({
              validator(_: unknown, value: unknown) {
                if (Number(form.getFieldValue(['forecast', 'school_holidays_impact']) ?? 0) !== 0 && !value) {
                  return Promise.reject(t('SETTINGS.INSIGHTS.FORECAST.VALIDATION.SCHOOL_REGION_REQUIRED'));
                }
                return Promise.resolve();
              },
            }),
          ],
          show: !forecastError && !!activeDepartmentId,
        },
        // --------- REWRITE BELOW: WEATHER ENABLED SWITCH + Weather Impact Fields ---------
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_ENABLED.LABEL'),
          description: '',
          name: ['forecast', 'weather_enabled'],
          valuePropName: 'checked',
          element: (
            <Switch
              defaultChecked={initialForecastValues.weather_enabled}
              disabled={forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId,
        },
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_HIGH_TEMP_IMPACT.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_IMPACT.TOOLTIP'),
          name: ['forecast', 'weather_high_temp_impact'],
          element: (
            <PercentageField
              min={-100}
              max={100}
              disabled={!weatherEnabled || forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId && weatherEnabled,
        },
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_LOW_TEMP_IMPACT.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_IMPACT.TOOLTIP'),
          name: ['forecast', 'weather_low_temp_impact'],
          element: (
            <PercentageField
              min={-100}
              max={100}
              disabled={!weatherEnabled || forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId && weatherEnabled,
        },
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_HEAVY_RAIN_IMPACT.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.WEATHER_IMPACT.TOOLTIP'),
          name: ['forecast', 'weather_heavy_rain_impact'],
          element: (
            <PercentageField
              min={-100}
              max={100}
              disabled={!weatherEnabled || forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          show: !forecastError && !!activeDepartmentId && weatherEnabled,
        },
        // --------- END WEATHER ENABLED SWITCH + Weather Impact Fields ---------
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.TREND_CORRECTION.LABEL'),
          description: t('SETTINGS.INSIGHTS.FORECAST.FIELDS.TREND_CORRECTION.TOOLTIP'),
          name: ['forecast', 'trend_correction'],
          element: (
            <InputNumber
              min={-50}
              max={50}
              step={0.1}
              disabled={forecastLoading || forecastSaving || !activeDepartmentId || forecastError}
            />
          ),
          rules: [
            {
              type: 'number',
              min: -50,
              max: 50,
              message: t('SETTINGS.INSIGHTS.FORECAST.VALIDATION.TREND_CORRECTION_RANGE'),
            },
          ],
          show: !forecastError && !!activeDepartmentId,
        },
      ],
    ],
  ];

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  return (
    <div className={className}>
      <h2>{t(scopeTitles[scope])}</h2>
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={isLoading || forecastLoading || forecastSaving}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChanged}
      />
    </div>
  );
};

export default InsightSettings;

type PercentageFieldProps = {
  value?: number;
  onChange?: (value: number) => void;
  min: number;
  max: number;
  disabled?: boolean;
};

const PercentageField: React.FC<PercentageFieldProps> = ({ value, onChange, min, max, disabled }) => {
  const normalizedValue = typeof value === 'number' ? value : 0;

  const handleSliderChange = (nextValue: number) => {
    onChange?.(nextValue);
  };

  return (
    <Slider
      style={{ width: '200px' }}
      min={min}
      max={max}
      value={normalizedValue}
      onChange={handleSliderChange}
      disabled={disabled}
    />
  );
};
