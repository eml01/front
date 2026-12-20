import { useWindowSize } from '@/hooks/use-window-size';
import { handleError } from '@/utils';
import { Checkbox, Form, Input, RadioChangeEvent, Select, message } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';

const { Option } = Select;
interface Props {
  className?: string;
  currentSettings: Partial<IAdminAccountSettings>;
}

const Dimona: React.FC<Props> = ({ className, currentSettings }) => {
  const { departmentId } = useParams();
  const disabled = departmentId === 'new';
  const [dimonaVersion, setDimonaVersion] = useState<number | null>();
  const { windowSize } = useWindowSize();

  useEffect(() => {
    setDimonaVersion(currentSettings.department?.dimonaKeyId);
  }, [currentSettings]);

  const onDimonaCertificateVersionChange = (e: RadioChangeEvent) => {
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/dimona/key`,
        {
          version: e.target.value,
        },
        {
          params: {
            departmentId,
          },
        },
      )
      .then(({ data }) => {
        setDimonaVersion(e.target.value == '2023' ? 4 : 3);
        message.success(`Dimona version switch to ${e.target.value} for department ${departmentId}`);
      })
      .catch((err) => {
        handleError(err);
      });
  };

  return (
    <div className={`${className} card-shadow`}>
      <h3>Dimona</h3>
      <Form.Item className="top" style={{ marginBottom: 0, display: 'flex', marginTop: 15 }}>
        <Form.Item
          name={['department', 'enableDimona']}
          valuePropName="checked"
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
        >
          <Checkbox>{`Activation DIMONA`}</Checkbox>
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Numéro de TVA"
          name={['department', 'dimonaId']}
          style={{
            display: 'inline-block',
            width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
            marginRight: 10,
          }}
        >
          <Input placeholder="Numéro de TVA" />
          {/* <Input placeholder="XXX-XXX-XXX" /> */}
        </Form.Item>
        <Form.Item
          label="Numéro ONSS"
          name={['department', 'onss']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
          rules={[
            {
              pattern: /^[0-9]*$/,
              message: '',
            },
          ]}
        >
          <Input placeholder="Numéro ONSS" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Numéro expéditeur"
          name={['department', 'senderNumber']}
          style={{
            display: 'inline-block',
            width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
            marginRight: 10,
          }}
        >
          <Input placeholder="Numéro expéditeur" />
        </Form.Item>
        <Form.Item
          label="Login"
          name={['department', 'dimonaLogin']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%' }}
        >
          <Input placeholder="Login" />
        </Form.Item>
      </Form.Item>
      {/* <Form.Item label="Dimona certificate version">
        <Radio.Group value={dimonaVersion == 3 ? 'legacy' : '2023'} onChange={onDimonaCertificateVersionChange}>
          <Radio value="2023">2023 Version</Radio>
          <Radio value="legacy">Legacy version</Radio>
        </Radio.Group>
      </Form.Item> */}
    </div>
  );
};

export default styled(Dimona)`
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
