import React, { FC } from 'react';
import { Form, Switch } from 'antd';
import { FormItemProps, SwitchProps } from 'antd/es';

type FormSwitchProps = {
  name: string | string[];
  label?: string;
  placeholder?: string;
  required?: boolean;
  switchProps?: SwitchProps;
  formItemProps?: FormItemProps;
};

export const FormSwitch: FC<FormSwitchProps> = ({ name, label, required = false, switchProps, formItemProps }) => {
  return (
    <Form.Item name={name} label={label} rules={[{ required: required }]} valuePropName={'checked'} {...formItemProps}>
      <Switch {...switchProps} />
    </Form.Item>
  );
};
