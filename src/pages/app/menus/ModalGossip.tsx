import AppContext from '@/pages/app/context';
import { UploadOutlined } from '@ant-design/icons';
import { Button, Form, Input, Modal, Upload } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalGossip: React.FC<Props> = ({ className, visible, setVisible }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const [form] = useForm();

  const [fileList, setFileList] = useState<any[]>([]);

  const onCancel = () => {
    setVisible(false);
    form.resetFields();
    setFileList([]);
  };

  const onCreateGossip = (values: any) => {
    const formData = new FormData();

    formData.append('text', values.text);
    fileList.forEach((file) => {
      formData.append('images[]', file.originFileObj);
    });

    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/super-admin/gossip`, formData, {
        params: {
          departmentId: activeDepartmentId,
        },
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      .then(() => {
        setVisible(false);
        form.resetFields();
        setFileList([]);
      })
      .catch((err) => console.log(err));
  };

  return (
    <Modal
      title="Create gossip"
      className={className}
      visible={visible}
      onCancel={onCancel}
      footer={[
        <Button key="back" onClick={onCancel}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" onClick={() => form.submit()}>
          {t('GLOBAL.SEND')}
        </Button>,
      ]}
    >
      <Form form={form} onFinish={onCreateGossip}>
        <Form.Item name="text">
          <Input.TextArea rows={5} />
        </Form.Item>
        <Form.Item name="images">
          <Upload
            listType="picture-card"
            fileList={fileList}
            onChange={({ fileList }) => setFileList(fileList)}
            beforeUpload={() => false} // prevent automatic upload
            accept="image/*"
          >
            <UploadOutlined />
          </Upload>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalGossip)``;
