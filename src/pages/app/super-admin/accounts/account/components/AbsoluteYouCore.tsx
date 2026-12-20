import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Checkbox, Form, Input, InputNumber, Select } from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';
interface Props {
  className?: string;
  currentSettings: Partial<IAdminAccountSettings>;
  form: FormInstance<any>;
}

const AbsoluteYouCore: React.FC<Props> = ({ className, form, currentSettings }) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const [opened, setOpened] = useState<boolean>(false);
  const [loadingSync, setLoadingSync] = useState<boolean>(false);
  const [pcs, setPcs] = useState<any[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getPc();
  }, []);

  useEffect(() => {
    form.setFieldsValue({ ...currentSettings });
  }, [currentSettings]);

  useEffect(() => {
    if (!opened) return;
    if (ref && ref.current) {
      window.scrollTo({ behavior: 'smooth', top: 9999999 });
    }
  }, [opened]);

  const onOpen = () => {
    setOpened(!opened);
  };

  const getPc = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/pc`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setPcs(data);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  return (
    <div ref={ref} className={`${className} card-shadow`}>
      <button className="title" type="button" onClick={onOpen} style={{ marginBottom: opened ? 15 : 0 }}>
        <h3>AbsoluteYOU CORE</h3>
        <span className="icon">{opened ? <i className="icon-angle-up" /> : <i className="icon-angle-down" />}</span>
      </button>
      {opened && (
        <>
          <Form.Item name={['account', 'absoluteyou_core_id']} rules={[{ required: true }]}>
            <InputNumber placeholder="Core ID" />
          </Form.Item>
          <Form.Item name={['account', 'absoluteyou_error_log_emails']} rules={[{ required: true }]}>
            <Input placeholder="Error log emails (xxx,xxx)" />
          </Form.Item>
          <Form.Item name={['account', 'absoluteyou_core_default_location']} rules={[{ required: true }]}>
            <InputNumber placeholder="Location" />
          </Form.Item>
          <Form.Item name={['account', 'absoluteyou_core_pc']} rules={[{ required: true }]}>
            <Select
              getPopupContainer={(trigger) => trigger}
              placeholder="Commission paritaire"
              optionFilterProp="children"
              showSearch
              filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {pcs.map((pc) => (
                <Select.Option key={pc.ay_id} value={pc.ay_id}>{`${pc.pc_number} - ${pc.desc_fr}`}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name={['account', 'absoluteyou_additional_pcs']}>
            <Select
              mode="multiple"
              getPopupContainer={(trigger) => trigger}
              placeholder="Commissions paritaires supplémentaires (optionnel)"
              optionFilterProp="children"
              showSearch
              allowClear
              filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {pcs.map((pc) => (
                <Select.Option key={`pc_extra_${pc.ay_id}`} value={pc.ay_id}>{`${pc.pc_number} - ${pc.desc_fr}`}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <Form.Item
              name={['account', 'absoluteyou_shyfter']}
              style={{ marginBottom: 0, marginRight: 24, flex: '0 0 auto' }}
              valuePropName="checked"
            >
              <Checkbox>From Shyfter to AY</Checkbox>
            </Form.Item>
            <Form.Item
              name={['account', 'absoluteyou_ay']}
              style={{ marginBottom: 0, marginRight: 24, flex: '0 0 auto' }}
              valuePropName="checked"
            >
              <Checkbox>From AY to Shyfter</Checkbox>
            </Form.Item>
            <Form.Item
              name={['account', 'absoluteyou_dimona_price']}
              style={{ marginBottom: 0, flex: '0 0 220px', minWidth: 180 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Dimona price</span>
                <InputNumber
                  placeholder="Dimona"
                  precision={3}
                  step={0.001}
                  stringMode
                  style={{ flex: 1, minWidth: 80 }}
                  min={0}
                />
              </div>
            </Form.Item>
          </div>
        </>
      )}
    </div>
  );
};

export default styled(AbsoluteYouCore)`
  .ant-input-number {
    width: 100%;
  }

  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    padding: 0;

    h3 {
      margin: 0;
    }
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 25px;

    .action {
      flex: 1;

      &.ay {
        background-color: #804ca7;
        border-color: #804ca7;
      }
    }
  }
`;
