import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import { Checkbox, Form, Input, message, Modal } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { IIacNewFilterProperty } from '../types/iac-filter.types';

interface Props {
  className?: string;
  filters: IIacNewFilterProperty[];
  modalCreateNewFilterVisible: boolean;
  filteredColumns: string[];
  setModalCreateNewFilterVisible: React.Dispatch<React.SetStateAction<boolean>>;
  getIacFilters: () => void;
}

const ModalCreateNewFilter: React.FC<Props> = ({
  className,
  filters,
  modalCreateNewFilterVisible,
  filteredColumns,
  setModalCreateNewFilterVisible,
  getIacFilters,
}) => {
  const history = useHistory();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();
  const [loading, setLoading] = useState(false);

  const onCancel = () => {
    setModalCreateNewFilterVisible(false);
    form.resetFields();
  };

  const onFinish = (values: any) => {
    setLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/iac/filters`,
        {
          ...values,
          filters,
          columns: filteredColumns,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Filter ${values.name} created`);
        localStorage.removeItem('iac-filters');
        localStorage.removeItem('iac-columns');
        getIacFilters();
        history.push(`/app/super-admin/iac/${data.id}`);
        setModalCreateNewFilterVisible(false);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Modal
      className={className}
      title={`Save filter`}
      onCancel={onCancel}
      maskClosable
      visible={modalCreateNewFilterVisible}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText="Create filter"
      cancelButtonProps={{ danger: true }}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item name="name" label="Filter name" rules={[{ required: true }]}>
          <Input placeholder="Name" size="large" />
        </Form.Item>
        <Form.Item name="global" valuePropName="checked">
          <Checkbox>Make this available to everyone</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalCreateNewFilter)``;
