import React from 'react';
import { Checkbox, Form, Input } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type CheckInOutAtWorkProps = {
  className?: string;
};

const CheckInOutAtWork: React.FC<CheckInOutAtWorkProps> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  return (
    <div className={className}>
      <h4>{t('Check In & Out at Work')}</h4>
      <Form.Item
        label={t('USERS.USER.PROFILE.CHECK_IN_OUT_AT_WORK_TITLE')}
        name={['params', 'subcontractor_vat']}
        colon={false}
      >
        <Input />
      </Form.Item>
      <Form.Item
        name={['params', 'subcontractor_foreign']}
        valuePropName="checked"
        colon={false}
        extra={t('USERS.USER.PROFILE.CHECK_IN_OUT_AT_WORK_FOREIGN_HINT')}
      >
        <Checkbox>{t('USERS.USER.PROFILE.CHECK_IN_OUT_AT_WORK_FOREIGN')}</Checkbox>
      </Form.Item>
    </div>
  );
};

const CheckInOutAtWorkStyled = styled(CheckInOutAtWork)`
  .ant-form-item {
    flex-direction: column;

    .ant-form-item-label {
      text-align: left;
    }
  }
`;

export default CheckInOutAtWorkStyled;
