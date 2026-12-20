import apiV3 from '@/api/v3';
import { useAppState } from '@/hooks/use-app-state';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError } from '@/utils';
import { Button, Form, InputNumber, Switch, message } from 'antd';
import TextArea from 'antd/es/input/TextArea';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import SettingsForm from '../../components/SettingsForm';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings | null;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

interface AiSettingsValues {
  enabled: boolean;
  default_prompt: string;
  historical_months: number;
  use_sections: boolean;
  use_skills: boolean;
  strict_skills: boolean;
  use_revenue: boolean;
  use_weather: boolean;
  use_compatibility: boolean;
  use_equity: boolean;
  optimize_costs: boolean;
  use_quotas: boolean;
  use_turnover: boolean;
  use_feedback: boolean;
  use_legal_constraints: boolean;
  respect_weekly_hours: boolean;
  check_availability: boolean;
  use_contractual_fallback: boolean;
  fallback_open_shifts: boolean;
}

const DEFAULTS: AiSettingsValues = {
  enabled: false,
  default_prompt: '',
  historical_months: 3,
  use_sections: true,
  use_skills: true,
  strict_skills: true,
  use_revenue: false,
  use_weather: false,
  use_compatibility: false,
  use_equity: false,
  optimize_costs: false,
  use_quotas: false,
  use_turnover: false,
  use_feedback: false,
  use_legal_constraints: true,
  respect_weekly_hours: true,
  check_availability: true,
  use_contractual_fallback: false,
  fallback_open_shifts: false,
};

const GeneralAi: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [savedValues, setSavedValues] = useState<AiSettingsValues>(DEFAULTS);

  const loadSettings = useCallback(async () => {
    if (!activeDepartment?.id) return;
    setIsLoading(true);
    try {
      const { response } = await apiV3<{ success?: boolean; data?: Record<string, any> }>(
        `v3/schedule/settings/${activeDepartment.id}`,
      );
      const data = response?.data ?? {};
      const vals: AiSettingsValues = {
        enabled: !!data.enabled,
        default_prompt: data.default_prompt ?? '',
        historical_months: data.historical_months ?? DEFAULTS.historical_months,
        use_sections: data.use_sections ?? DEFAULTS.use_sections,
        use_skills: data.use_skills ?? DEFAULTS.use_skills,
        strict_skills: data.strict_skills ?? DEFAULTS.strict_skills,
        use_revenue: data.use_revenue ?? DEFAULTS.use_revenue,
        use_weather: data.use_weather ?? DEFAULTS.use_weather,
        use_compatibility: data.use_compatibility ?? DEFAULTS.use_compatibility,
        use_equity: data.use_equity ?? DEFAULTS.use_equity,
        optimize_costs: data.optimize_costs ?? DEFAULTS.optimize_costs,
        use_quotas: data.use_quotas ?? DEFAULTS.use_quotas,
        use_turnover: data.use_turnover ?? DEFAULTS.use_turnover,
        use_feedback: data.use_feedback ?? DEFAULTS.use_feedback,
        use_legal_constraints: data.use_legal_constraints ?? DEFAULTS.use_legal_constraints,
        respect_weekly_hours: data.respect_weekly_hours ?? DEFAULTS.respect_weekly_hours,
        check_availability: data.check_availability ?? DEFAULTS.check_availability,
        use_contractual_fallback: data.use_contractual_fallback ?? DEFAULTS.use_contractual_fallback,
        fallback_open_shifts: data.fallback_open_shifts ?? DEFAULTS.fallback_open_shifts,
      };
      setSavedValues(vals);
      form.setFieldsValue(vals);
      setFormHasChanged(false);
    } catch (error) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  }, [activeDepartment?.id, form]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const enabled = Form.useWatch('enabled', form) ?? false;
  const useSkills = Form.useWatch('use_skills', form) ?? false;

  const hasSection = !!activeDepartment?.params?.enableSection;
  const hasSkill = !!activeDepartment?.params?.enableSkill;
  const hasInsights = !!activeDepartment?.params?.insights;

  const elements = useMemo(
    () => [
      {
        title: t('SETTINGS.SCHEDULES.AI.SECTION_GENERAL'),
        visible: true,
      },
      {
        title: t('SETTINGS.SCHEDULES.AI.SECTION_MODULES'),
        visible: enabled,
      },
      {
        title: t('SETTINGS.SCHEDULES.AI.SECTION_CONSTRAINTS'),
        visible: enabled,
      },
    ],
    [t, enabled],
  );

  const lists: ISettingsListElement[][][] = useMemo(
    () => [
      // ── Section 1: General ──
      [
        [
          {
            label: t('SETTINGS.SCHEDULES.AI.ENABLE_PLANNING_GENERATION.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.ENABLE_PLANNING_GENERATION.DESCRIPTION'),
            name: 'enabled',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: true,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.PLANNING_GENERATION_DEFAULT_PROMPT.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.PLANNING_GENERATION_DEFAULT_PROMPT.DESCRIPTION'),
            name: 'default_prompt',
            element: (
              <TextArea
                rows={5}
                maxLength={1000}
                placeholder={t('SETTINGS.SCHEDULES.AI.PLANNING_GENERATION_DEFAULT_PROMPT.PLACEHOLDER')}
                disabled={!enabled}
              />
            ),
            elementBelow: true,
            style: { marginTop: 12 },
            elementAddon: (
              <Button
                type="link"
                onClick={async () => {
                  if (!activeDepartment?.id) return;
                  setIsSuggesting(true);
                  try {
                    const months = form.getFieldValue('historical_months') ?? 3;
                    const { response } = await apiV3<{
                      success?: boolean;
                      data?: { suggested_prompt?: string };
                    }>(`v3/schedule/settings/${activeDepartment.id}/suggest-prompt?months=${months}`);
                    const suggested = response?.data?.suggested_prompt;
                    if (suggested) {
                      form.setFieldsValue({ default_prompt: suggested.trim() });
                      setFormHasChanged(true);
                      message.success(t('SETTINGS.SCHEDULES.AI.SUGGEST_PROMPT.SUCCESS'));
                    }
                  } catch (error) {
                    handleError(error);
                  } finally {
                    setIsSuggesting(false);
                  }
                }}
                disabled={!enabled}
                loading={isSuggesting}
              >
                {t('SETTINGS.SCHEDULES.AI.SUGGEST_PROMPT.BUTTON')}
              </Button>
            ),
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.HISTORICAL_MONTHS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.HISTORICAL_MONTHS.DESCRIPTION'),
            name: 'historical_months',
            element: <InputNumber min={1} max={24} disabled={!enabled} style={{ width: 80 }} />,
            show: enabled,
          },
        ],
      ],
      // ── Section 2: Modules & data ──
      [
        [
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_SECTIONS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_SECTIONS.DESCRIPTION'),
            name: 'use_sections',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled && hasSection,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_SKILLS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_SKILLS.DESCRIPTION'),
            name: 'use_skills',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled && hasSkill,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.STRICT_SKILLS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.STRICT_SKILLS.DESCRIPTION'),
            name: 'strict_skills',
            valuePropName: 'checked',
            style: { margin: 0, paddingLeft: 24 },
            element: <Switch />,
            show: enabled && hasSkill && useSkills,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_REVENUE.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_REVENUE.DESCRIPTION'),
            name: 'use_revenue',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled && hasInsights,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_WEATHER.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_WEATHER.DESCRIPTION'),
            name: 'use_weather',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled && hasInsights,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_COMPATIBILITY.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_COMPATIBILITY.DESCRIPTION'),
            name: 'use_compatibility',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_EQUITY.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_EQUITY.DESCRIPTION'),
            name: 'use_equity',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.OPTIMIZE_COSTS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.OPTIMIZE_COSTS.DESCRIPTION'),
            name: 'optimize_costs',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_QUOTAS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_QUOTAS.DESCRIPTION'),
            name: 'use_quotas',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled && hasInsights,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_TURNOVER.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_TURNOVER.DESCRIPTION'),
            name: 'use_turnover',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_FEEDBACK.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_FEEDBACK.DESCRIPTION'),
            name: 'use_feedback',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
        ],
      ],
      // ── Section 3: Constraints & rules ──
      [
        [
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_LEGAL_CONSTRAINTS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_LEGAL_CONSTRAINTS.DESCRIPTION'),
            name: 'use_legal_constraints',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.RESPECT_WEEKLY_HOURS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.RESPECT_WEEKLY_HOURS.DESCRIPTION'),
            name: 'respect_weekly_hours',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.CHECK_AVAILABILITY.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.CHECK_AVAILABILITY.DESCRIPTION'),
            name: 'check_availability',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.USE_CONTRACTUAL_FALLBACK.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.USE_CONTRACTUAL_FALLBACK.DESCRIPTION'),
            name: 'use_contractual_fallback',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
          {
            label: t('SETTINGS.SCHEDULES.AI.FALLBACK_OPEN_SHIFTS.LABEL'),
            description: t('SETTINGS.SCHEDULES.AI.FALLBACK_OPEN_SHIFTS.DESCRIPTION'),
            name: 'fallback_open_shifts',
            valuePropName: 'checked',
            style: { margin: 0 },
            element: <Switch />,
            show: enabled,
          },
        ],
      ],
    ],
    [enabled, useSkills, hasSection, hasSkill, hasInsights, activeDepartment?.id, isSuggesting, form, t],
  );

  const onValuesChange = useCallback(() => {
    const current = form.getFieldsValue(true) as AiSettingsValues;
    const changed = (Object.keys(DEFAULTS) as (keyof AiSettingsValues)[]).some(
      (key) => current[key] !== savedValues[key],
    );
    setFormHasChanged(changed);
  }, [form, savedValues]);

  const onReset = useCallback(() => {
    form.setFieldsValue(savedValues);
    setFormHasChanged(false);
  }, [form, savedValues]);

  const onFinish = useCallback(
    async (values: AiSettingsValues) => {
      if (!activeDepartment?.id) return;
      setIsSaving(true);
      try {
        const payload = {
          enabled: !!values.enabled,
          default_prompt: values.default_prompt?.trim() ?? '',
          historical_months: values.historical_months ?? 3,
          use_sections: !!values.use_sections,
          use_skills: !!values.use_skills,
          strict_skills: !!values.strict_skills,
          use_revenue: !!values.use_revenue,
          use_weather: !!values.use_weather,
          use_compatibility: !!values.use_compatibility,
          use_equity: !!values.use_equity,
          optimize_costs: !!values.optimize_costs,
          use_quotas: !!values.use_quotas,
          use_turnover: !!values.use_turnover,
          use_feedback: !!values.use_feedback,
          use_legal_constraints: !!values.use_legal_constraints,
          respect_weekly_hours: !!values.respect_weekly_hours,
          check_availability: !!values.check_availability,
          use_contractual_fallback: !!values.use_contractual_fallback,
          fallback_open_shifts: !!values.fallback_open_shifts,
        };

        await apiV3(`v3/schedule/settings/${activeDepartment.id}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        setSavedValues(payload as AiSettingsValues);
        form.setFieldsValue(payload);
        setFormHasChanged(false);
        message.success(t('GLOBAL.SAVE_OK'));
      } catch (error) {
        handleError(error);
      } finally {
        setIsSaving(false);
      }
    },
    [activeDepartment?.id, form, t],
  );

  return (
    <div className={className}>
      <div className="title-container">
        <span className="gradient-text">
          <h2>{t('SETTINGS.SCHEDULES.AI.TITLE')}</h2>
        </span>
      </div>
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={isSaving || isLoading}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChange}
      />
    </div>
  );
};

export default styled(GeneralAi)`
  .title-container {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  .gradient-text {
    background: linear-gradient(90deg, #a259ff 0%, #f24e1e 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;

    h2 {
      margin: 0;
      font-weight: 700;
    }
  }

  .ant-btn-link {
    padding-left: 0;
  }
`;
