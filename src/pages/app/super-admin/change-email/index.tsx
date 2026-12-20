import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { Button, Divider, Form, Input, message } from 'antd';
import Axios from 'axios';
import React, { useState } from 'react';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const AppSuperAdminChangeEmailPage: React.FC<Props> = ({ className }) => {
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const onFinish = (values: any) => {
    setIsSaving(true);
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/update-email`, {
      ...values,
    })
      .then(({ data }) => {
        setIsSaving(false);
        message.success(data.result);
        form.resetFields();
      })
      .catch((error) => {
        console.log(error);
        message.error(error.response?.data?.result);
      });
  };

  return (
    <ContainerView>
      <TableView className={className}>
        <header>
          <h2>Modification adresse email</h2>
        </header>
        <Form layout="vertical" size="large" form={form} onFinish={onFinish}>
          <Form.Item label="Ancien email" name={'old'} rules={[{ required: true }]}>
            <Input placeholder="Ancien email" />
          </Form.Item>
          <Form.Item label="Nouvel email" name={'new'} rules={[{ required: true }]}>
            <Input placeholder="Nouvel email" />
          </Form.Item>
          <Divider />
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={isSaving}>
              Mettre à jour
            </Button>
          </Form.Item>
        </Form>
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminChangeEmailPage)`
  form {
    padding: 0 20px 20px;
  }
`;
