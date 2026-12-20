import { handleError } from '@/utils';
import { FormSelect } from '@/pages/app/components/form';
import { Form, message, Select, Spin, Switch } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../components/FormActions';
import { useUpdateProSettings, useUpdateUpdateProSettings } from './hooks';

interface Props {
  className?: string;
}

interface FormValues {
  locationId: string | null;
  costCenterId: string | null;
  weeklySyncEnabled: boolean;
  weeklyClockingSyncDay: number | null;
  weeklyClockingSyncHour: number | null;
}

const DAY_OPTIONS: { value: number; labelKey: string }[] = [
  { value: 1, labelKey: 'GLOBAL.MONDAY' },
  { value: 2, labelKey: 'GLOBAL.TUESDAY' },
  { value: 3, labelKey: 'GLOBAL.WEDNESDAY' },
  { value: 4, labelKey: 'GLOBAL.THURSDAY' },
  { value: 5, labelKey: 'GLOBAL.FRIDAY' },
  { value: 6, labelKey: 'GLOBAL.SATURDAY' },
  { value: 7, labelKey: 'GLOBAL.SUNDAY' },
];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => ({
  value: hour,
  label: `${String(hour).padStart(2, '0')}:00`,
}));

const DEFAULT_SYNC_DAY = 1;
const DEFAULT_SYNC_HOUR = 9;

const isWeeklySyncEnabled = (day?: number | null, hour?: number | null) => day != null && hour != null;

const HrUpdatePro: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<FormValues>();
  const { settings, isLoading } = useUpdateProSettings();
  const { updateUpdateProSettings, isLoading: isSaving } = useUpdateUpdateProSettings();
  const [formHasChanged, setFormHasChanged] = useState(false);
  const weeklySyncEnabled = Form.useWatch('weeklySyncEnabled', form);

  useEffect(() => {
    if (settings?.data) {
      const { weeklyClockingSyncDay, weeklyClockingSyncHour, locationId, costCenterId } = settings.data;
      form.setFieldsValue({
        locationId,
        costCenterId,
        weeklySyncEnabled: isWeeklySyncEnabled(weeklyClockingSyncDay, weeklyClockingSyncHour),
        weeklyClockingSyncDay,
        weeklyClockingSyncHour,
      });
    }
  }, [settings]);

  const onFinish = async (values: FormValues) => {
    if (!values.locationId || !values.costCenterId) return;
    try {
      await updateUpdateProSettings({
        locationId: Number(values.locationId),
        costCenterId: Number(values.costCenterId),
        weeklyClockingSyncDay: values.weeklySyncEnabled ? Number(values.weeklyClockingSyncDay) : null,
        weeklyClockingSyncHour: values.weeklySyncEnabled ? Number(values.weeklyClockingSyncHour) : null,
      });
      message.success(t('settings.module.update-pro.settings-saved'));
      setFormHasChanged(false);
    } catch (error: any) {
      const serverErrors = error?.response?.errors;
      if (serverErrors) {
        form.setFields(
          Object.entries(serverErrors).map(([name, errors]) => ({
            name,
            errors: Array.isArray(errors) ? (errors as string[]) : [errors as string],
          })),
        );
      } else {
        handleError(error);
      }
    }
  };

  const onReset = () => {
    form.resetFields();
    if (settings?.data) {
      const { weeklyClockingSyncDay, weeklyClockingSyncHour } = settings.data;
      form.setFieldsValue({
        locationId: settings.data.locationId,
        costCenterId: settings.data.costCenterId,
        weeklySyncEnabled: isWeeklySyncEnabled(weeklyClockingSyncDay, weeklyClockingSyncHour),
        weeklyClockingSyncDay,
        weeklyClockingSyncHour,
      });
    }
    setFormHasChanged(false);
  };

  const onValuesChange = (changed: Partial<FormValues>) => {
    setFormHasChanged(true);

    if ('weeklySyncEnabled' in changed) {
      if (changed.weeklySyncEnabled) {
        const { weeklyClockingSyncDay, weeklyClockingSyncHour } = form.getFieldsValue();
        form.setFieldsValue({
          weeklyClockingSyncDay: weeklyClockingSyncDay ?? DEFAULT_SYNC_DAY,
          weeklyClockingSyncHour: weeklyClockingSyncHour ?? DEFAULT_SYNC_HOUR,
        });
      } else {
        form.setFieldsValue({ weeklyClockingSyncDay: null, weeklyClockingSyncHour: null });
      }
    }
  };

  const locations = settings?.fields.locations || [];
  const costCenters = settings?.fields.costCenters || [];

  return (
    <div className={className}>
      <h2>Update Pro</h2>
      <Spin spinning={isLoading}>
        <Form
          form={form}
          layout="vertical"
          size="large"
          onFinish={onFinish}
          onValuesChange={onValuesChange}
          style={{ backgroundColor: 'white', borderRadius: 10, padding: 25 }}
        >
          <Form.Item
            name="locationId"
            label={t('settings.module.update-pro.location')}
            rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
          >
            <Select
              placeholder={t('settings.module.update-pro.location-placeholder')}
              options={locations.map((l) => ({ label: l.name, value: l.id }))}
              showSearch
              optionFilterProp="label"
              allowClear
            />
          </Form.Item>
          <Form.Item
            name="costCenterId"
            label={t('settings.module.update-pro.cost-center')}
            rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
          >
            <Select
              placeholder={t('settings.module.update-pro.cost-center-placeholder')}
              options={costCenters.map((c) => ({ label: c.name, value: c.id }))}
              showSearch
              optionFilterProp="label"
              allowClear
            />
          </Form.Item>

          <div className="weekly-sync-header">
            <div>
              <h3 className="section-title">{t('settings.module.update-pro.weekly-sync-title')}</h3>
              <p className="section-description">{t('settings.module.update-pro.weekly-sync-description')}</p>
            </div>
            <Form.Item name="weeklySyncEnabled" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>

          {weeklySyncEnabled && (
            <div className="weekly-sync-fields">
              <FormSelect
                name="weeklyClockingSyncDay"
                label={t('settings.module.update-pro.weekly-sync-day')}
                placeholder={t('settings.module.update-pro.weekly-sync-day-placeholder')}
                formItemProps={{ required: true }}
                selectProps={{
                  allowClear: false,
                  optionFilterProp: 'label',
                  options: DAY_OPTIONS.map((d) => ({ value: d.value, label: t(d.labelKey) })),
                }}
              />
              <FormSelect
                name="weeklyClockingSyncHour"
                label={t('settings.module.update-pro.weekly-sync-hour')}
                placeholder={t('settings.module.update-pro.weekly-sync-hour-placeholder')}
                formItemProps={{ required: true }}
                selectProps={{
                  allowClear: false,
                  optionFilterProp: 'label',
                  options: HOUR_OPTIONS,
                }}
              />
            </div>
          )}

          <FormActions saving={isSaving} active={formHasChanged} onReset={onReset} />
        </Form>
      </Spin>
    </div>
  );
};

export default styled(HrUpdatePro)`
  h2 {
    margin-bottom: 15px;
  }

  .weekly-sync-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    margin-top: 25px;
  }

  .section-title {
    padding-top: 0 !important;
    margin-top: 0;
    margin-bottom: 5px;
  }

  .section-description {
    color: rgba(0, 0, 0, 0.45);
    margin-bottom: 0;
  }

  .weekly-sync-fields {
    display: flex;
    gap: 20px;
    margin-top: 20px;

    .ant-form-item {
      flex: 1;
    }
  }
`;
