import React, { FC } from 'react';
import styled from 'styled-components';
import { Form, Switch } from 'antd';
import { useTranslation } from 'react-i18next';

type FormScheduleSwitchProps = {
  name: string;
  label: string;
  show?: boolean;
  className?: string;
};

const FormScheduleSwitch: FC<FormScheduleSwitchProps> = ({ show = true, name, label, className }) => {
  const { t } = useTranslation();

  if (!show) {
    return null;
  }

  return (
    <div className={className}>
      <label>{t(label)}</label>
      <Form.Item name={name} valuePropName="checked" style={{ margin: 0 }}>
        <Switch />
      </Form.Item>
    </div>
  );
};

const FormScheduleSwitchStyled = styled(FormScheduleSwitch)`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export default FormScheduleSwitchStyled;
