import React, { FC, useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import FormActions from '../../FormActions';
import { useForm } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { useUpdateAcertaProfile } from '../hooks';
import { Col, DatePicker, Form, Input, message, Row, Select, Tooltip } from 'antd';
import { V4AcertaProfileUpdatePayload, V4GetProfileResponse } from '../types/profile.types';

type AcertaFieldsProps = {
  profile: V4GetProfileResponse;
  userRecordId: string;
  className?: string;
};

const AcertaFields: FC<AcertaFieldsProps> = ({ profile, userRecordId, className }) => {
  const { t } = useTranslation();
  const [form] = useForm();
  const [formHasChanged, setFormHasChanged] = useState(false);
  const { updateAcertaProfile, isLoading: saving } = useUpdateAcertaProfile(userRecordId, () => {
    setFormHasChanged(false);
    message.success(t('users.profile.acerta.profile-saved'));
  });

  useEffect(() => {
    onReset();
  }, [form, profile]);

  const onReset = () => {
    if (!profile) {
      return;
    }

    setFormHasChanged(false);
    form.setFieldsValue({
      employmentEmployeeType: profile.data.employmentEmployeeType,
      workPermit: profile.data.workPermit,
      businessUnitDefault: profile.data.businessUnitDefault,
      jointCommitteeDefault: profile.data.jointCommitteeDefault,
      acertaDayContracts: profile.flags.acertaDayContracts,
      workPermitValidUntil: profile.data.workPermitValidUntil ? moment(profile.data.workPermitValidUntil) : undefined,
    });
  };

  const onFinish = (values: V4AcertaProfileUpdatePayload) => {
    updateAcertaProfile({
      ...values,
      workPermitValidUntil: values.workPermitValidUntil
        ? moment(values.workPermitValidUntil).format('YYYY-MM-DD')
        : undefined,
    });
  };

  return (
    <div className={className}>
      <span className={'title-wrapper'}>
        <h4>{t('users.profile.acerta.profile-title')}</h4>
      </span>
      <Form form={form} layout="vertical" onFinish={onFinish} onValuesChange={() => setFormHasChanged(true)}>
        <Row gutter={[20, 0]}>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('users.profile.acerta.work-permit-valid-until')} name={'workPermitValidUntil'}>
              <DatePicker style={{ width: '100%' }} format="L" size={'large'} />
            </Form.Item>
          </Col>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('users.profile.acerta.work-permit')} name={'workPermit'}>
              <Input size={'large'} />
            </Form.Item>
          </Col>
          {/*<Col lg={8} md={12} style={{ width: '100%', display: 'flex', alignItems: 'center' }}>*/}
          {/*  <div>*/}
          {/*    {t('users.profile.acerta.day-contracts')}*/}
          {/*    <Tooltip title={t('users.profile.acerta.day-contracts-tooltip')}>*/}
          {/*      <Icon*/}
          {/*        icon={['fas', profile.flags.acertaDayContracts ? 'square-check' : 'square-xmark']}*/}
          {/*        color={profile.flags.acertaDayContracts ? colors.green : colors.red}*/}
          {/*        style={{ marginLeft: '3px' }}*/}
          {/*        size={'lg'}*/}
          {/*      />*/}
          {/*    </Tooltip>*/}
          {/*  </div>*/}
          {/*</Col>*/}
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('users.profile.acerta.employment-employee-type')} name={'employmentEmployeeType'}>
              <Select
                allowClear
                size="large"
                options={profile.meta?.employeeTypes?.map(({ id, label }) => ({
                  value: id,
                  label: label,
                }))}
              />
            </Form.Item>
          </Col>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('users.profile.acerta.default-business-unit')} name={'businessUnitDefault'}>
              <Input size={'large'} />
            </Form.Item>
          </Col>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('users.profile.acerta.default-joint-committee')} name={'jointCommitteeDefault'}>
              <Select
                allowClear
                size="large"
                options={profile.meta?.jointCommittees?.map(({ id, label }) => ({
                  value: id,
                  label: label,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <FormActions saving={saving} onReset={onReset} active={formHasChanged} />
      </Form>
    </div>
  );
};

const AcertaFieldsStyled = styled(AcertaFields)`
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

export default AcertaFields;
