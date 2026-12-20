import AppContext from '@/pages/app/context';
import { IAnnualizationConfig } from '@/types/annualization.model';
import { handleError } from '@/utils';
import { Button, Col, DatePicker, Form, Input, InputNumber, Row, Select, Spin, Tooltip, message } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const ConfigFormPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { configId } = useParams() as { configId?: string };
  const [form] = Form.useForm();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEditing = !!configId;

  useEffect(() => {
    if (isEditing) {
      fetchConfig();
    }
  }, [configId]);

  const fetchConfig = () => {
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => {
        const config = data?.data || data;
        form.setFieldsValue({
          name: config.name,
          calculationBase: config.calculationBase || config.calculation_base,
          referenceHours: config.referenceHours || config.reference_hours || 1607,
          weeklyLow: config.weeklyLow || config.weekly_low || 35,
          weeklyHigh: config.weeklyHigh || config.weekly_high || 42,
          hs25Rate: Math.round(((config.hs25Rate || config.hs_25_rate || 1.25) - 1) * 100),
          hs50Rate: Math.round(((config.hs50Rate || config.hs_50_rate || 1.50) - 1) * 100),
          hs25Threshold: config.hs25Threshold || config.hs_25_threshold || 8,
          closurePolicy: config.closurePolicy || config.closure_policy || 'pay',
          periodStart: (config.periodStart || config.period_start) ? moment(config.periodStart || config.period_start) : undefined,
          periodEnd: (config.periodEnd || config.period_end) ? moment(config.periodEnd || config.period_end) : undefined,
        });
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onFinish = (values: any) => {
    setSaving(true);
    const payload = {
      name: values.name,
      departmentId: activeDepartmentId,
      calculation_base: values.calculationBase,
      reference_hours: values.referenceHours,
      weekly_low: values.weeklyLow,
      weekly_high: values.weeklyHigh,
      hs_25_rate: 1 + (values.hs25Rate || 25) / 100,
      hs_50_rate: 1 + (values.hs50Rate || 50) / 100,
      hs_25_threshold: values.hs25Threshold,
      closure_policy: values.closurePolicy,
      period_start: values.periodStart ? values.periodStart.format('YYYY-MM-DD') : undefined,
      period_end: values.periodEnd ? values.periodEnd.format('YYYY-MM-DD') : undefined,
    };

    const request = isEditing
      ? axios.put(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}`, payload)
      : axios.post(`${process.env.REACT_APP_API_URL}/v3/annualization/configs`, payload);

    request
      .then(() => {
        message.success(t(isEditing ? 'ANNUALIZATION.CONFIG.UPDATED' : 'ANNUALIZATION.CONFIG.CREATED'));
        history.goBack();
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setSaving(false);
      });
  };

  return (
    <div className={className}>
      <div className="header">
        <h2>{isEditing ? t('ANNUALIZATION.CONFIG.EDIT') : t('ANNUALIZATION.CONFIG.CREATE')}</h2>
        <Button onClick={() => history.goBack()}>{t('GLOBAL.BACK')}</Button>
      </div>
      <Spin spinning={loading}>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            referenceHours: 1607,
            weeklyLow: 35,
            weeklyHigh: 42,
            calculationBase: 'planned',
            hs25Rate: 25,
            hs50Rate: 50,
            hs25Threshold: 8,
            closurePolicy: 'pay',
          }}
        >
          <Row gutter={[20, 10]}>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="name"
                label={t('GLOBAL.NAME')}
                rules={[{ required: true, message: t('FORMS.NAME_REQUIRED') }]}
              >
                <Input placeholder={t('ANNUALIZATION.CONFIG.NAME_PLACEHOLDER')} />
              </Form.Item>
            </Col>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="calculationBase"
                label={t('ANNUALIZATION.CONFIG.CALCULATION_BASE')}
                rules={[{ required: true }]}
              >
                <Select>
                  <Select.Option value="planned">
                    {t('ANNUALIZATION.CONFIG.CALCULATION_BASES.planned')}
                  </Select.Option>
                  <Select.Option value="clockin">
                    {t('ANNUALIZATION.CONFIG.CALCULATION_BASES.clockin')}
                  </Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="closurePolicy"
                label={t('ANNUALIZATION.CONFIG.CLOSURE_POLICY')}
              >
                <Select>
                  <Select.Option value="pay">{t('ANNUALIZATION.CONFIG.CLOSURE_POLICIES.pay')}</Select.Option>
                  <Select.Option value="carry">{t('ANNUALIZATION.CONFIG.CLOSURE_POLICIES.carry')}</Select.Option>
                  <Select.Option value="reset">{t('ANNUALIZATION.CONFIG.CLOSURE_POLICIES.reset')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[20, 10]}>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="referenceHours"
                label={t('ANNUALIZATION.CONFIG.REFERENCE_HOURS')}
                rules={[{ required: true }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} step={1} />
              </Form.Item>
            </Col>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="weeklyLow"
                label={t('ANNUALIZATION.CONFIG.WEEKLY_LOW')}
                rules={[{ required: true }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="weeklyHigh"
                label={t('ANNUALIZATION.CONFIG.WEEKLY_HIGH')}
                rules={[{ required: true }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[20, 10]}>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="periodStart"
                label={t('ANNUALIZATION.CONFIG.REFERENCE_START')}
                rules={[{ required: true }]}
              >
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item
                name="periodEnd"
                label={t('ANNUALIZATION.CONFIG.REFERENCE_END')}
                rules={[{ required: true }]}
              >
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={[20, 10]}>
            <Col lg={5} md={8} style={{ width: '100%' }}>
              <Form.Item
                name="hs25Rate"
                label={
                  <span>
                    {t('ANNUALIZATION.CONFIG.HS25_RATE')}&nbsp;
                    <Tooltip title={t('ANNUALIZATION.CONFIG.HS25_RATE_TOOLTIP')}>
                      <QuestionCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                    </Tooltip>
                  </span>
                }
              >
                <InputNumber style={{ width: '100%' }} min={0} step={1} addonAfter="%" />
              </Form.Item>
            </Col>
            <Col lg={5} md={8} style={{ width: '100%' }}>
              <Form.Item
                name="hs50Rate"
                label={
                  <span>
                    {t('ANNUALIZATION.CONFIG.HS50_RATE')}&nbsp;
                    <Tooltip title={t('ANNUALIZATION.CONFIG.HS50_RATE_TOOLTIP')}>
                      <QuestionCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                    </Tooltip>
                  </span>
                }
              >
                <InputNumber style={{ width: '100%' }} min={0} step={1} addonAfter="%" />
              </Form.Item>
            </Col>
            <Col lg={5} md={8} style={{ width: '100%' }}>
              <Form.Item
                name="hs25Threshold"
                label={
                  <span>
                    {t('ANNUALIZATION.CONFIG.HS25_THRESHOLD')}&nbsp;
                    <Tooltip title={t('ANNUALIZATION.CONFIG.HS25_THRESHOLD_TOOLTIP')}>
                      <QuestionCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                    </Tooltip>
                  </span>
                }
              >
                <InputNumber style={{ width: '100%' }} min={0} step={0.5} addonAfter="h" />
              </Form.Item>
            </Col>
          </Row>
          <div className="form-actions">
            <Button onClick={() => history.goBack()}>{t('GLOBAL.CANCEL')}</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              {isEditing ? t('GLOBAL.SAVE') : t('GLOBAL.CREATE')}
            </Button>
          </div>
        </Form>
      </Spin>
    </div>
  );
};

export default styled(ConfigFormPage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      margin: 0;
    }
  }

  .form-actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
    margin-top: 20px;
  }
`;
