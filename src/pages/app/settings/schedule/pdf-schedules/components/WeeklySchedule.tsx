import ScrollToTop from '@/components/ScrollToTop';
import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Button, Drawer, Form, Input, message, Select, Switch } from 'antd';
import _ from 'lodash';
import React, { FC, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useCreateWeeklySchedule, useUpdateWeeklySchedule } from '../hooks';
import { WeeklySchedulesResponse } from '../types';
import FormScheduleSwitch from './FormScheduleSwitch';

type DrawerWeeklyScheduleProps = {
  className?: string;
  visible: boolean;
  weeklySchedule?: WeeklySchedulesResponse | null;
  onClose: () => void;
};

const DrawerWeeklySchedule: FC<DrawerWeeklyScheduleProps> = ({ className, visible, weeklySchedule, onClose }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();
  const { drawerWidth } = useWindowSize();
  const {
    loadingUserCategories,
    userCategories,
    tasks,
    sections,
    resources,
    features,
    featuresContext,
  } = useAppState();

  const { createWeeklySchedule, isLoading: createLoading } = useCreateWeeklySchedule(
    () => onClose(),
    (error) => message.error(error?.response?.message),
  );
  const { updateWeeklySchedule, isLoading: updateLoading } = useUpdateWeeklySchedule(
    weeklySchedule?.id || '',
    () => onClose(),
    (error) => message.error(error?.response?.message),
  );

  const switchFields: { label: string; name: string; show?: boolean }[] = [
    {
      name: 'accessibility',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.ACCESSIBILITY',
    },
    {
      name: 'shiftsColors',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.SHIFTS_COLOR',
    },
    {
      name: 'freeshifts',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.DISPLAY_FREE_SHIFTS',
      show: true,
    },
    {
      name: 'tasks',
      label: 'GLOBAL.TASKS',
      show: hasFeature(features, FeatureSlug.TASKS) && !!tasks?.length,
    },
    {
      name: 'section',
      label: 'GLOBAL.SECTION',
      show: hasFeature(features, FeatureSlug.SECTIONS) && !!sections?.length,
    },
    {
      name: 'skills',
      label: 'GLOBAL.SKILLS',
      show: hasFeature(features, FeatureSlug.SKILLS),
    },
    {
      name: 'comment',
      label: 'GLOBAL.COMMENT',
    },
    {
      name: 'breaks',
      label: 'GLOBAL.BREAKS',
    },
    {
      name: 'totalHours',
      label: 'GLOBAL.TOTAL_HOURS',
    },
    {
      name: 'attributes',
      label: 'GLOBAL.ATTRIBUTES',
      show: hasFeature(features, FeatureSlug.ATTRIBUTES) && !!resources?.length,
    },
    {
      name: 'niss',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.NISS/STATUS',
    },
    {
      name: 'cost',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.DISPLAY_COST',
    },
    {
      name: 'generation',
      label: 'SETTINGS.TOOLBOX.WEEK_TEMPLATES.DISPLAY_GENERATION',
    },
  ];

  useEffect(() => {
    form.resetFields();
    let fieldsValue: any = {};

    if (weeklySchedule) {
      fieldsValue = {
        ...fieldsValue,
        ..._(weeklySchedule)
          .pick([
            'name',
            'recipients',
            'accessibility',
            'shiftsColors',
            'freeshifts',
            'tasks',
            'section',
            'skills',
            'comment',
            'breaks',
            'totalHours',
            'attributes',
            'niss',
            'cost',
            'generation',
            'autosend',
            'userCategories',
          ])
          .value(),
      };
    }
    form.setFieldsValue(fieldsValue);
  }, [weeklySchedule]);

  const onFinish = async (values: any) => {
    if (weeklySchedule && !_.isEmpty(weeklySchedule)) {
      updateWeeklySchedule(values);
    } else {
      createWeeklySchedule(values);
    }
  };

  return (
    <Drawer
      forceRender
      destroyOnClose
      maskClosable={false}
      title={
        weeklySchedule?.id
          ? t('WEEKLY_SCHEDULES.WEEKLY_SCHEDULE_MODIFICATION')
          : t('WEEKLY_SCHEDULES.ADDING_WEEKLY_SCHEDULE')
      }
      placement="right"
      visible={visible}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name="name" label={t('GLOBAL.NAME')} rules={[{ required: true }]}>
          <Input placeholder={t('GLOBAL.NAME')} />
        </Form.Item>
        <Form.Item name="recipients" label={t('GLOBAL.RECIPIENTS')}>
          <Select mode={'tags'} placeholder={t('WEEKLY_SCHEDULES.RECIPIENTS_PLACEHOLDER')} />
        </Form.Item>
        <div className={'auto-send'}>
          <label>{t('WEEKLY_SCHEDULES.AUTOSEND')}</label>
          <Form.Item name="autosend" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
        </div>
        <Form.Item name="userCategories" label={t('GLOBAL.USER_CATEGORIES')}>
          <Select
            mode="multiple"
            placeholder={t('FORMS.USER_CATEGORIES_PLACEHOLDER')}
            allowClear
            getPopupContainer={(trigger) => trigger.parentNode}
            loading={loadingUserCategories}
            disabled={loadingUserCategories}
            options={userCategories?.map((category) => ({
              value: category.id,
              label: category.name,
            }))}
          />
        </Form.Item>
        {switchFields.map((field) => (
          <FormScheduleSwitch {...field} />
        ))}
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={updateLoading || createLoading}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default styled(DrawerWeeklySchedule)`
  .ant-form-item-label {
    font-weight: bold;
  }

  .auto-send {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
`;
