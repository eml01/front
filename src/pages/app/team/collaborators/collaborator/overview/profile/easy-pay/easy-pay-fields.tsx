import React, { FC, useEffect } from 'react';
import moment from 'moment';
import styled from 'styled-components';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { useUpdateEasyPayProfile } from '../hooks';
import { Button, Col, DatePicker, Form, message, Row, Select } from 'antd';
import { V4EasyPayProfileUpdatePayload, V4GetProfileResponse } from '../types/profile.types';

type EasyPayFieldsProps = {
  profile: V4GetProfileResponse;
  userRecordId: string;
  className?: string;
};

const EasyPayFields: FC<EasyPayFieldsProps> = ({ className, profile, userRecordId }) => {
  const [form] = useForm();
  const { t } = useTranslation();
  const { updateEasyPayProfile, isLoading: updatingProfile } = useUpdateEasyPayProfile(userRecordId, () => {
    message.success(t('general.easy-pay.profile-saved'));
  });

  useEffect(() => {
    if (!profile) {
      return;
    }

    form.setFieldsValue({
      paymentMethod: profile.data.paymentMethod,
      employmentStartDate: profile.data.employmentStartDate ? moment(profile.data.employmentStartDate) : undefined,
    });
  }, [form, profile]);

  const onFinish = (values: V4EasyPayProfileUpdatePayload) => {
    updateEasyPayProfile({
      ...values,
      employmentStartDate: values.employmentStartDate
        ? moment(values.employmentStartDate).format('YYYY-MM-DD')
        : undefined,
    });
  };

  return (
    <div className={className}>
      <span className={'title-wrapper'}>
        <h4>{t('general.easy-pay.profile-title')}</h4>
      </span>
      <Form form={form} onFinish={onFinish}>
        <Row gutter={[20, 0]}>
          <Col lg={12} style={{ width: '100%' }}>
            <Form.Item label={t('general.easy-pay.payment-method')} name="paymentMethod" rules={[{ required: true }]}>
              <Select size="large" style={{ width: '100%' }}>
                {profile.meta.paymentMethods?.map((p) => (
                  <Select.Option key={p.id} value={p.id}>
                    {p.label}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col lg={12} style={{ width: '100%' }}>
            <Form.Item
              label={t('general.easy-pay.employment-start-date')}
              name="employmentStartDate"
              rules={[{ required: true }]}
            >
              <DatePicker size="large" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Button type={'primary'} role={''} onClick={() => form.submit()} loading={updatingProfile}>
          {t('GLOBAL.SAVE')}
        </Button>
      </Form>
    </div>
  );
};

const EasyPayFieldsStyled = styled(EasyPayFields)`
  .title-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 10px 0 20px 0;

    h4 {
      margin: 0 !important;
    }
  }
`;

export default EasyPayFieldsStyled;
