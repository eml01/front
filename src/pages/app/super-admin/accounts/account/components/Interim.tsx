import { IUserStatus } from '@/types/user-status.model';
import { useWindowSize } from '@/hooks/use-window-size';
import { Checkbox, Form, Input, Select } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';
interface Props {
  className?: string;
  currentSettings: Partial<IAdminAccountSettings>;
  statuses: IUserStatus[];
}

const Interim: React.FC<Props> = ({ className, currentSettings, statuses }) => {
  const [opened, setOpened] = useState<boolean>(false);
  const ref = useRef<HTMLDivElement>(null);
  const { windowSize } = useWindowSize();

  useEffect(() => {
    if (!opened) return;
    if (ref && ref.current) {
      window.scrollTo({ behavior: 'smooth', top: 9999999 });
    }
  }, [opened]);

  const onOpen = () => {
    setOpened(!opened);
  };

  return (
    <div ref={ref} className={`${className} card-shadow`}>
      <button className="title" type="button" onClick={onOpen} style={{ marginBottom: opened ? 15 : 0 }}>
        <h3>Emails Interim</h3>
        <span className="icon">{opened ? <i className="icon-angle-up" /> : <i className="icon-angle-down" />}</span>
      </button>
      {opened && (
        <>
          <Form.Item
            name={['department', 'interim', 'active_confirmation_email']}
            valuePropName="checked"
            style={{ marginBottom: 0 }}
          >
            <Checkbox>{`Activer`}</Checkbox>
          </Form.Item>
          <Form.Item
            label="Destinataires (&#x26A0; séparer les adresses par des points-virgules ';')"
            name={['department', 'interim', 'update_confirmation_email']}
            style={{
              display: 'inline-block',
              width: '100%',
              marginRight: 10,
            }}
          >
            <Input.TextArea placeholder="email@email.com;email1@email.com;email2@test.com" />
          </Form.Item>
          <Form.Item label="Status" name={['department', 'interim', 'status_confirmation_email']} style={{ flex: 1 }}>
            <Select
              mode="multiple"
              placeholder="Status"
              showSearch
              allowClear
              filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {statuses.map((status) => (
                <Select.Option value={status.id!}>{status.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name={['department', 'interim', 'grouped_confirmation_email']} valuePropName="checked">
            <Checkbox>{`Emails groupés`}</Checkbox>
          </Form.Item>
        </>
      )}
    </div>
  );
};

export default styled(Interim)`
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
`;
