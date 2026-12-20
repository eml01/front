import React, { FC } from 'react';
import { FormItemProps } from 'antd/es';
import { DatePicker, DatePickerProps, Form } from 'antd';

type FormDateProps = {
  name: string | string[];
  label?: string;
  placeholder?: string;
  required?: boolean;
  size?: 'small' | 'middle' | 'large';
  dateProps?: DatePickerProps;
  formItemProps?: FormItemProps;
};

export const FormDate: FC<FormDateProps> = ({
  name,
  label,
  placeholder,
  required = false,
  size = 'large',
  dateProps,
  formItemProps,
}) => {
  return (
    <Form.Item name={name} label={label} rules={[{ required: required }]} {...formItemProps}>
      <DatePicker placeholder={placeholder || label} size={size} {...dateProps} />
    </Form.Item>
  );
};
