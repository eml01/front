import { useAppState } from '@/hooks/use-app-state';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, WEEKDAYS } from '@/utils';
import { Breadcrumb as AntdBreadcrumb, Button, Checkbox, Form, Input, message, Select, Spin, Table } from 'antd';
import { useForm } from 'antd/es/form/Form';
import React, { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import {
  useTurnoverTemplate,
  useTurnoverTemplateCreate,
  useTurnoverTemplateTable,
  useTurnoverTemplateUpdate,
} from '../hooks';
import { ComponentCreateTemplate, TemplateData, V4TurnoverTemplateResponse } from '../types';
import { generateEmptyTemplate } from '../utils';

type InputTableProps = {
  templateId: string | null;
  createMode: boolean;
  sectionEnabled: boolean;
  settings: {
    start_hour: number;
    end_hour: number;
    dynamic_hour: boolean;
  };
  manualStaffCalculation: boolean;
  hours: number[];
  createTemplateValues: ComponentCreateTemplate | null;
  onChangeCreateTemplate: (template: ComponentCreateTemplate | null) => void;
  className?: string;
};

type FormValues = {
  name: string;
  is_default: boolean;
  section_id: string;
  data: { [$key: string]: number };
};

const InputTable: FC<InputTableProps> = ({
  hours,
  className,
  templateId,
  sectionEnabled,
  createMode,
  createTemplateValues,
  onChangeCreateTemplate,
  manualStaffCalculation,
}) => {
  const [data, setData] = useState<TemplateData[]>([]);
  const [template, setTemplate] = useState<ComponentCreateTemplate | V4TurnoverTemplateResponse | undefined>(undefined);

  const history = useHistory();
  const [form] = useForm();
  const { t } = useTranslation();
  const { sections, features, featuresContext } = useAppState();
  const { columns } = useTurnoverTemplateTable(form, hours, manualStaffCalculation, template);
  const { turnoverTemplate, loading } = useTurnoverTemplate(templateId, !createMode);
  const { createTemplate, isLoading: createLoading } = useTurnoverTemplateCreate(() => {
    message.success(t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATE_UPDATED'));
    history.push('/app/settings/insights/turnover-templates');
  });
  const { updateTemplate, isLoading: updateLoading } = useTurnoverTemplateUpdate(templateId, () => {
    message.success(t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATE_UPDATED'));
    history.push('/app/settings/insights/turnover-templates');
  });

  useEffect(() => {
    const defaultData = WEEKDAYS.map((day) => ({
      id: day,
      day: t(`GLOBAL.${day.toUpperCase()}`),
      sum: 0,
    }));

    setData(defaultData);
  }, []);

  useEffect(() => {
    setTemplate(createTemplateValues || turnoverTemplate || generateEmptyTemplate(hours));
  }, [turnoverTemplate, createTemplateValues, hours]);

  // SET DEFAULT FIELD VALUES + CALCULATE DEFAULT SUMS
  useEffect(() => {
    if (!template) return;

    form.setFieldsValue({
      ...template,
    });

    if (template.details) {
      const newSums: any = {};

      template.details.forEach(({ day_in_week, hour, value }) => {
        const day = WEEKDAYS[parseInt(day_in_week) - 1];

        newSums[day] = (newSums[day] || 0) + value;
        form.setFieldsValue({
          data: {
            [`${day}_${hour}`]: value || null,
          },
        });
      });

      setData((prev) => prev.map(({ id, day }) => ({ id, day, sum: newSums[id] || 0 })));
    }
  }, [template]);

  const handleTotal = (_: any, values: FormValues) => {
    const newSums = Object.entries(values.data).reduce((acc, [key, value]) => {
      const [day] = key.split('_');
      acc[day] = (acc[day] || 0) + (value || 0);
      return acc;
    }, {} as any);

    setData((prev) => prev.map(({ id, day }) => ({ id, day, sum: newSums[id] })));
  };

  const onFinish = (values: FormValues) => {
    const newDetails = Object.entries(values.data).reduce((acc, [key, value]) => {
      const [day, hour] = key.split('_');
      acc[day] = {
        ...acc[day],
        [hour]: value || 0,
      };
      return acc;
    }, {} as any);

    const payload = {
      name: values.name,
      sectionId: values.section_id || '',
      isDefault: values.is_default,
      details: newDetails,
    };

    createMode ? createTemplate(payload) : updateTemplate(payload);
  };

  const onTemplateDuplicateGo = () => {
    form.resetFields();
    onChangeCreateTemplate({
      name: '',
      is_default: false,
      section_id: template!.section_id,
      details: template!.details || [],
    });
    history.push(`/app/settings/insights/turnover-templates/create`, {
      templateId: null,
    });
    message.success(t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.DUPLICATE_MESSAGE'));
  };

  return (
    <div className={className}>
      <AntdBreadcrumb separator={'>'}>
        <AntdBreadcrumb.Item
          className={'clickable-breadcrumb'}
          onClick={() => history.push('/app/settings/insights/turnover-templates')}
        >
          {t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATES')}
        </AntdBreadcrumb.Item>
        <AntdBreadcrumb.Item>{template?.name}</AntdBreadcrumb.Item>
      </AntdBreadcrumb>
      <div className="container">
        <Spin spinning={loading && !createMode}>
          <Form layout="vertical" form={form} onFinish={onFinish} onValuesChange={handleTotal}>
            <div className={'duplicate-default-wrapper'}>
              {!createMode && (
                <Button onClick={onTemplateDuplicateGo} type={'default'}>
                  <i className={'icon-copy'} />
                  {t('GLOBAL.DUPLICATE')}
                </Button>
              )}
              <Form.Item className={'default_checkbox'} name="is_default" valuePropName={'checked'}>
                <Checkbox>{t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.APPLY_DEFAULT')}</Checkbox>
              </Form.Item>
            </div>
            <div className={'inputs-wrapper'}>
              <Form.Item name="name" label={t('GLOBAL.NAME')} rules={[{ required: true }]}>
                <Input placeholder={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATE_NAME')} size="large" />
              </Form.Item>
              {hasFeature(features, FeatureSlug.SECTIONS) && sectionEnabled && (
                <Form.Item name="section_id" label={t('GLOBAL.SECTION')} rules={[{ required: true }]}>
                  <Select
                    size={'large'}
                    allowClear={true}
                    disabled={!createMode}
                    options={sections.map((s) => ({ value: s.id, label: s.name })) as any}
                    placeholder={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.SELECT_PLACEHOLDER')}
                  />
                </Form.Item>
              )}
            </div>
            <Table
              columns={columns}
              dataSource={data}
              rowKey="id"
              pagination={false}
              className="turnover-template-table"
              scroll={{ x: 'max-content' }}
            />
            <Button
              className="submit-btn"
              htmlType="submit"
              size="large"
              type="primary"
              loading={createLoading || updateLoading}
              disabled={createLoading || updateLoading}
            >
              {t(
                createMode
                  ? 'SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.CREATE_TEMPLATE'
                  : 'SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.SAVE_TEMPLATE',
              )}
            </Button>
          </Form>
        </Spin>
      </div>
    </div>
  );
};

export const InputTableStyled = styled(InputTable)`
  .container {
    background-color: white;
    padding: 20px;
  }

  .default_checkbox {
    margin-bottom: 0;
    width: fit-content;
    margin-left: auto;

    .ant-checkbox-wrapper {
      display: flex;
      flex-direction: row-reverse;
    }
  }

  .duplicate-default-wrapper {
    display: flex;

    button {
      margin-bottom: 20px;
    }
  }

  .inputs-wrapper {
    display: flex;
    gap: 10px;

    .ant-row {
      flex: 1;
      margin-bottom: 30px;
    }

    .ant-select {
      color: #626a7c;
    }
  }

  .ant-breadcrumb {
    margin-bottom: 20px;

    .clickable-breadcrumb {
      cursor: pointer;

      &:hover {
        color: rgb(0, 0, 0, 0.85);
      }
    }
  }

  .turnover-template-table {
    margin-bottom: 20px;

    .ant-form-item {
      margin-bottom: 0;
    }

    .over {
      color: red;
    }

    .percentage-input {
      min-width: 30px;
      width: 30px;
      height: 30px;
      padding: 0;
      color: lightgray;
      background: #efefef50;

      .ant-input-number-handler-wrap {
        display: none;
      }

      .ant-input-number-input {
        padding: 0;
        text-align: center;
      }

      &.hasValue {
        color: #00a651;
        background: #00a65130;
      }
    }

    .ant-table-cell {
      padding: 15px 2px;
    }

    th {
      text-align: center;
      font-size: 12px;
    }

    .submit-btn {
      margin: 15px 0;
    }
  }
`;
