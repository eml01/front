import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError } from '@/utils';
import { Form, InputNumber, Select, Spin } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import OvertimeRestCard from '@/pages/app/reports/pay-france/settings/OvertimeRestCard';
import SectionSplitCard from '@/pages/app/reports/pay-france/settings/SectionSplitCard';
import SettingsForm from '../../components/SettingsForm';

/**
 * Two-Select time picker for the payroll-reports hour ranges.
 *
 * AntD's native TimePicker has a footgun in v4: panel selections do not
 * commit to the form state until the OK button is clicked, and the input
 * field display diverges from the form value while the panel is open.
 * Result: the user picks 00:00, sees "00:00" in the input, hits save,
 * and the previous value is what gets PATCHed. Replacing the wheel
 * picker with two explicit dropdowns eliminates the commit ambiguity
 * (each Select.onChange fires synchronously and pushes a fresh Moment
 * into the form state).
 *
 * Form.Item injects `value` (a Moment) and `onChange` via cloneElement
 * on the direct child, which is this component.
 */
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: i,
  label: String(i).padStart(2, '0'),
}));
const MINUTE_OPTIONS = [0, 15, 30, 45].map((m) => ({
  value: m,
  label: String(m).padStart(2, '0'),
}));

/**
 * Cross-field rule for the "Majoration appliquée" (_increase) fields:
 * if any of the related range fields on the left is filled, the
 * increase becomes required. Using AntD's `dependencies` on the
 * Form.Item triggers re-validation as soon as those fields change,
 * so the user gets live feedback (red border + message) rather than
 * waiting for the save click.
 */
const requiredWhenAnyOf = (...fieldNames: string[]) => [
  ({ getFieldValue }: { getFieldValue: (name: string) => unknown }) => ({
    validator(_: unknown, value: unknown) {
      const someFilled = fieldNames.some((f) => {
        const v = getFieldValue(f);
        return v !== null && v !== undefined && v !== '';
      });
      if (someFilled && (value === null || value === undefined || value === '')) {
        return Promise.reject(new Error('Majoration requise quand la tranche est renseignée'));
      }
      return Promise.resolve();
    },
  }),
];

const HourMinutePicker: React.FC<{
  value?: moment.Moment | null;
  onChange?: (value: moment.Moment | null) => void;
  /**
   * Optional lower bound. Options producing a time strictly below
   * this Moment are disabled. Used to chain consecutive ranges
   * (e.g. night slot 2 start ≥ night slot 1 end).
   */
  min?: moment.Moment | null;
}> = ({ value, onChange, min }) => {
  const hour = value && moment.isMoment(value) ? value.hours() : undefined;
  const minute = value && moment.isMoment(value) ? value.minutes() : undefined;
  const minHour = min && moment.isMoment(min) ? min.hours() : null;
  const minMinute = min && moment.isMoment(min) ? min.minutes() : null;

  const hourOptions =
    minHour === null ? HOUR_OPTIONS : HOUR_OPTIONS.map((o) => ({ ...o, disabled: o.value < minHour }));

  const minuteOptions =
    minHour === null || minMinute === null || hour === undefined || hour > minHour
      ? MINUTE_OPTIONS
      : hour === minHour
      ? MINUTE_OPTIONS.map((o) => ({ ...o, disabled: o.value < minMinute }))
      : MINUTE_OPTIONS;

  const emit = (h: number | undefined, m: number | undefined) => {
    if (h === undefined || m === undefined) {
      onChange?.(null);
      return;
    }
    onChange?.(moment({ hour: h, minute: m, second: 0 }));
  };

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <Select
        value={hour}
        onChange={(h: number) => emit(h, minute ?? 0)}
        options={hourOptions}
        style={{ width: 64 }}
        showSearch
        optionFilterProp="label"
      />
      <span style={{ fontWeight: 600 }}>:</span>
      <Select
        value={minute}
        onChange={(m: number) => emit(hour ?? 0, m)}
        options={minuteOptions}
        style={{ width: 64 }}
      />
    </span>
  );
};

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const HrPayrollReports: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [data, setData] = useState<any>({});
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  // Lower bounds for each "next slot starts where the previous one ends"
  // chain. lists rebuild whenever these change so InputNumber `min` /
  // HourMinutePicker `min` update live.
  const extraSlot1End = Form.useWatch('extra_hours_slot1_end', form) as number | undefined;
  const extraSlot2End = Form.useWatch('extra_hours_slot2_end', form) as number | undefined;
  const nightSlot1End = Form.useWatch('night_hours_slot1_end', form) as moment.Moment | undefined;
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  useEffect(() => {
    if (!activeDepartment) {
      return;
    }
    setData({});
    setLoading(true);
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/settings/payroll`, {
        params: {
          departmentId: activeDepartment?.id,
        },
      })
      .then(({ data }) => {
        if (mounted) {
          const newData = data?.data || {};
          form.setFieldsValue({
            // extra_hours_* fields are weekly hour thresholds (raw decimals
            // like 35, 43, 99), not times of day — pass through as-is.
            ...newData,
            // night_hours_* are times of day and need Moment for the picker.
            night_hours_slot1_start: decimalToMoment(newData.night_hours_slot1_start),
            night_hours_slot1_end: decimalToMoment(newData.night_hours_slot1_end),
            night_hours_slot2_start: decimalToMoment(newData.night_hours_slot2_start),
            night_hours_slot2_end: decimalToMoment(newData.night_hours_slot2_end),
          });
          setData(newData || {});
          setLoading(false);
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.log(error);
        }
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [activeDepartment]);

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    form.setFieldsValue({
      // extra_hours_* are raw decimals, passed through; night_hours_* are
      // times of day, converted to Moment for the picker.
      ...data,
      night_hours_slot1_start: decimalToMoment(data.night_hours_slot1_start),
      night_hours_slot1_end: decimalToMoment(data.night_hours_slot1_end),
      night_hours_slot2_start: decimalToMoment(data.night_hours_slot2_start),
      night_hours_slot2_end: decimalToMoment(data.night_hours_slot2_end),
    });
  };

  const onFinish = (values: any) => {
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/settings/payroll`,
        {
          data: {
            // extra_hours_* go out as plain numbers; only night_hours_* are
            // Moments that need converting back to decimal hours.
            ...values,
            night_hours_slot1_start: momentToDecimal(values.night_hours_slot1_start),
            night_hours_slot1_end: momentToDecimal(values.night_hours_slot1_end),
            night_hours_slot2_start: momentToDecimal(values.night_hours_slot2_start),
            night_hours_slot2_end: momentToDecimal(values.night_hours_slot2_end),
          },
        },
        {
          params: {
            departmentId: activeDepartment?.id,
          },
        },
      )
      .then((response) => {
        const newData = response.data?.data || {};
        // data state always holds the raw decimals from the API; the form
        // converts to Moment via decimalToMoment when reading from state.
        updateCurrentSettings(newData)
          .then(() => {})
          .catch((error) => {
            handleError(error);
          });
        setData(newData || {});
      })
      .catch((error) => {
        handleError(error);
      });
  };

  if (loading) {
    return <Spin spinning={true} />;
  }

  const elements = [
    {
      title: t('SETTINGS.ACCOUNT.PAYROLL.TITLES.EXTRA_HOURS_1'),
      visible: true,
    },
    {
      title: t('SETTINGS.ACCOUNT.PAYROLL.TITLES.EXTRA_HOURS_2'),
      visible: true,
    },
    {
      title: t('SETTINGS.ACCOUNT.PAYROLL.TITLES.NIGHT_HOURS'),
      visible: true,
    },
    {
      title: t('SETTINGS.ACCOUNT.PAYROLL.TITLES.PUBLIC_HOLIDAYS_HOURS'),
      visible: true,
    },
    {
      title: t('SETTINGS.ACCOUNT.PAYROLL.TITLES.SUNDAY_HOURS'),
      visible: true,
    },
  ];

  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.EXTRA_HOURS_SLOT_1'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.EXTRA_HOURS_SLOT_1'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['extra_hours_slot1_start']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={0} step={1} addonAfter="h" />
                </Form.Item>
                <span style={{ marginLeft: 15, marginRight: 15, textTransform: 'lowercase' }}>{t('GLOBAL.AND')}</span>
                <Form.Item name={['extra_hours_slot1_end']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={0} step={1} addonAfter="h" />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['extra_hours_slot1_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['extra_hours_slot1_start', 'extra_hours_slot1_end']}
                rules={requiredWhenAnyOf('extra_hours_slot1_start', 'extra_hours_slot1_end')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.EXTRA_HOURS_SLOT_2'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.EXTRA_HOURS_SLOT_2'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['extra_hours_slot2_start']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={extraSlot1End ?? 0} step={1} addonAfter="h" />
                </Form.Item>
                <span style={{ marginLeft: 15, marginRight: 15, textTransform: 'lowercase' }}>{t('GLOBAL.AND')}</span>
                <Form.Item name={['extra_hours_slot2_end']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={extraSlot1End ?? 0} step={1} addonAfter="h" />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['extra_hours_slot2_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['extra_hours_slot2_start', 'extra_hours_slot2_end']}
                rules={requiredWhenAnyOf('extra_hours_slot2_start', 'extra_hours_slot2_end')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.EXTRA_HOURS_SLOT_3'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.EXTRA_HOURS_SLOT_3'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['additional_hours_slot1_percent']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={1} step={1} addonAfter={'%'} />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['additional_hours_slot1_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['additional_hours_slot1_percent']}
                rules={requiredWhenAnyOf('additional_hours_slot1_percent')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.EXTRA_HOURS_SLOT_4'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.EXTRA_HOURS_SLOT_4'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['additional_hours_slot1_percent']} style={{ margin: 0 }}>
                  <InputNumber style={{ width: 100 }} type="number" min={1} step={1} addonAfter={'%'} />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['additional_hours_slot2_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['additional_hours_slot1_percent']}
                rules={requiredWhenAnyOf('additional_hours_slot1_percent')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.NIGHT_HOURS_SLOT_1'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.NIGHT_HOURS_SLOT_1'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['night_hours_slot1_start']} style={{ margin: 0 }}>
                  <HourMinutePicker />
                </Form.Item>
                <span style={{ marginLeft: 25, marginRight: 15, textTransform: 'lowercase' }}>{t('GLOBAL.AND')}</span>
                <Form.Item name={['night_hours_slot1_end']} style={{ margin: 0 }}>
                  <HourMinutePicker />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['night_hours_slot1_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['night_hours_slot1_start', 'night_hours_slot1_end']}
                rules={requiredWhenAnyOf('night_hours_slot1_start', 'night_hours_slot1_end')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.NIGHT_HOURS_SLOT_2'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.NIGHT_HOURS_SLOT_2'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Form.Item name={['night_hours_slot2_start']} style={{ margin: 0 }}>
                  <HourMinutePicker min={nightSlot1End ?? null} />
                </Form.Item>
                <span style={{ marginLeft: 15, marginRight: 15, textTransform: 'lowercase' }}>{t('GLOBAL.AND')}</span>
                <Form.Item name={['night_hours_slot2_end']} style={{ margin: 0 }}>
                  <HourMinutePicker />
                </Form.Item>
              </div>
            </div>
          ),
          elementAddon: (
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 25 }}>
              <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
              <Form.Item
                name={['night_hours_slot2_increase']}
                style={{ margin: 0, marginLeft: 15 }}
                dependencies={['night_hours_slot2_start', 'night_hours_slot2_end']}
                rules={requiredWhenAnyOf('night_hours_slot2_start', 'night_hours_slot2_end')}
              >
                <InputNumber
                  style={{ width: 100 }}
                  type="number"
                  min={0}
                  step={1}
                  parser={(value) => {
                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                  }}
                  addonAfter={'%'}
                />
              </Form.Item>
            </div>
          ),
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.PUBLIC_HOLIDAYS_HOURS_SLOT_1'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.PUBLIC_HOLIDAYS_HOURS_SLOT_1'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex', marginTop: 15 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
                <Form.Item name={['public_holidays_generic_increase']} style={{ margin: 0, marginLeft: 15 }}>
                  <InputNumber
                    style={{ width: 100 }}
                    type="number"
                    min={0}
                    step={1}
                    parser={(value) => {
                      return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                    }}
                    addonAfter={'%'}
                  />
                </Form.Item>
              </div>
            </div>
          ),
          show: true,
          width: '75%',
        },
      ],
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.PUBLIC_HOLIDAYS_HOURS_SLOT_2'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.PUBLIC_HOLIDAYS_HOURS_SLOT_2'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex', marginTop: 15 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
                <Form.Item name={['public_holidays_first_may_increase']} style={{ margin: 0, marginLeft: 15 }}>
                  <InputNumber
                    style={{ width: 100 }}
                    type="number"
                    min={0}
                    step={1}
                    parser={(value) => {
                      return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                    }}
                    addonAfter={'%'}
                  />
                </Form.Item>
              </div>
            </div>
          ),
          show: true,
          width: '75%',
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.ACCOUNT.PAYROLL.NAMES.SUNDAY_HOURS'),
          description: t('SETTINGS.ACCOUNT.PAYROLL.DESCRIPTIONS.SUNDAY_HOURS'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex', marginTop: 15 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <span>{t('SETTINGS.ACCOUNT.PAYROLL.MAJORITY')}</span>
                <Form.Item name={['sunday_increase']} style={{ margin: 0, marginLeft: 15 }}>
                  <InputNumber
                    style={{ width: 100 }}
                    type="number"
                    min={0}
                    step={1}
                    parser={(value) => {
                      return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                    }}
                    addonAfter={'%'}
                  />
                </Form.Item>
              </div>
            </div>
          ),
          show: true,
          width: '75%',
        },
      ],
    ],
  ];

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  return (
    <div className={className}>
      <h2>{t('REPORTS.PAY_PERIODS.TITLE')}</h2>
      <SectionSplitCard />
      <OvertimeRestCard />
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={loading}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChanged}
      />
    </div>
  );
};

export default styled(HrPayrollReports)`
  .ant-row {
    margin-bottom: 20px;
  }

  .ant-col.center {
    display: flex;
    align-items: center;
    justify-content: center;
    .form-items-group.one-line .ant-row {
      margin-bottom: 0;
    }
  }

  .ant-col p {
    color: ${colors.grey};
    font-size: 12px;
  }

  /* Conditional-required error message: float it under the input
     instead of letting it expand the Form.Item width, so the row
     stays horizontally aligned with rows that pass validation. */
  .ant-form-item-has-error {
    position: relative;
  }
  .ant-form-item-has-error .ant-form-item-explain,
  .ant-form-item-has-error .ant-form-item-extra {
    position: absolute;
    top: 100%;
    left: 0;
    white-space: nowrap;
    margin-top: 2px;
    pointer-events: none;
  }

  @media (max-width: 992px) {
    .ant-col.center {
      display: block;
    }
  }
`;

function decimalToMoment(decimal: number | null | undefined): moment.Moment | null {
  if (decimal === null || decimal === undefined) return null;
  const value = typeof decimal === 'string' ? parseFloat(decimal) : decimal;
  if (!Number.isFinite(value)) return null;
  const hours = Math.floor(value);
  const minutes = Math.round((value - hours) * 60);
  return moment({ hour: hours, minute: minutes, second: 0 });
}

function momentToDecimal(m: moment.Moment | null | undefined): number | null {
  if (m === null || m === undefined || !moment.isMoment(m)) return null;
  return m.hours() + m.minutes() / 60;
}
