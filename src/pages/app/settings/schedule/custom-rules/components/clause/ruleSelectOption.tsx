import React from 'react';
import { Select } from 'antd';

// Plain function on purpose: antd Select only recognizes direct Select.Option children,
// so this cannot be a wrapping component.
export const renderRuleSelectOption = (value: string, label: string, desc: string) => (
  <Select.Option key={value} value={value} label={label}>
    <div className="opt-row">
      <span className="opt-label">{label}</span>
      {desc && <span className="opt-desc">{desc}</span>}
    </div>
  </Select.Option>
);
