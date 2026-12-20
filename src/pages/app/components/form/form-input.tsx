import React, { FC } from 'react';
import { Form, Input } from 'antd';
import { FormItemProps, InputProps } from 'antd/es';

type FormInputProps = {
  name: string | number | (string | number)[];
  label?: string;
  placeholder?: string;
  required?: boolean;
  size?: 'small' | 'middle' | 'large';
  inputProps?: InputProps;
  formItemProps?: FormItemProps;
};

export const FormInput: FC<FormInputProps> = ({
  name,
  label,
  placeholder,
  required = false,
  size = 'large',
  inputProps,
  formItemProps,
}) => {
  return (
    <Form.Item name={name} label={label} rules={[{ required: required }]} {...formItemProps}>
      <Input placeholder={placeholder || label} {...inputProps} size={size} />
    </Form.Item>
  );
};
