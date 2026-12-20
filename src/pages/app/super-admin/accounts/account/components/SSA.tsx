import { IField } from '@/types/field.model';
import { useWindowSize } from '@/hooks/use-window-size';
import { Form, Input, Select } from 'antd';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

const { Option } = Select;
interface Props {
  className?: string;
  currentSettings: any;
}

const SSA: React.FC<Props> = ({ className, currentSettings }) => {
  const { departmentId } = useParams();
  const disabled = departmentId === 'new';
  const { windowSize } = useWindowSize();

  return (
    <div className={`${className} card-shadow`}>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Nom du secrétariat social"
          name={['ssa', 'hrPartnerId']}
          style={{
            display: 'inline-block',
            width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
            marginRight: 10,
          }}
        >
          <Select
            disabled={disabled}
            getPopupContainer={(trigger) => trigger}
            placeholder="Choisir le secrétariat social"
            optionFilterProp="children"
            allowClear
          >
            {currentSettings?.hrPartners
              ?.sort((a, b) => a.name.localeCompare(b.name))
              .map((hrPartner: { id: string; name: string }) => {
                const { id, name } = hrPartner;
                return (
                  <Option key={`hrPartner_${id}`} value={id!}>
                    {name}
                  </Option>
                );
              })}
          </Select>
        </Form.Item>
        <Form.Item
          label="N° client"
          name={['ssa', 'clientId']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
        >
          <Input placeholder="N° client" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Mapping du NISS"
          name={['ssa', 'nissMapping']}
          style={{
            display: 'inline-block',
            width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
            marginRight: 10,
          }}
        >
          <Select
            disabled={disabled}
            getPopupContainer={(trigger) => trigger}
            placeholder="Choisir le champ du NISS"
            optionFilterProp="children"
          >
            {currentSettings?.userFields?.map((field: IField) => {
              const { id, name } = field;
              return (
                <Option key={`userField_${id}`} value={id!}>
                  {name}
                </Option>
              );
            })}
          </Select>
        </Form.Item>
        <Form.Item
          label="Export URL"
          name={['ssa', 'export_url']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
        >
          <Input placeholder="Export URL" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Export username"
          name={['ssa', 'export_username']}
          style={{
            display: 'inline-block',
            width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
            marginRight: 10,
          }}
        >
          <Input placeholder="Export username" />
        </Form.Item>
        <Form.Item
          label="Export password"
          name={['ssa', 'export_password']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
        >
          <Input placeholder="Export password" />
        </Form.Item>
      </Form.Item>
    </div>
  );
};

export default styled(SSA)`
  .top {
    > .ant-form-item-control {
      > .ant-form-item-control-input {
        > .ant-form-item-control-input-content {
          display: flex;
        }
      }
    }
  }
`;
