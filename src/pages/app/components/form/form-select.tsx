import React, { FC } from 'react';
import { Form, Select } from 'antd';
import { FormItemProps, SelectProps } from 'antd/es';

type FormSelectProps = {
  name: string | number | (string | number)[];
  children?: React.ReactNode;
  label?: string;
  placeholder?: string;
  required?: boolean;
  loading?: boolean;
  size?: 'small' | 'middle' | 'large';
  selectProps?: SelectProps;
  formItemProps?: FormItemProps;
};

export const FormSelect: FC<FormSelectProps> = ({
  name,
  label,
  placeholder,
  required = false,
  loading = false,
  size = 'large',
  children,
  selectProps,
  formItemProps,
}) => {
  return (
    <Form.Item name={name} label={label} rules={[{ required: required }]} {...formItemProps}>
      <Select
        allowClear
        showSearch
        loading={loading}
        disabled={loading}
        placeholder={placeholder || label}
        optionFilterProp="children"
        size={size}
        getPopupContainer={(trigger) => trigger}
        {...selectProps}
      >
        {children}
      </Select>
    </Form.Item>
  );
};
