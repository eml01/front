import React, { useEffect } from 'react';
import CustomColorPicker from '@/pages/app/components/CustomColorPicker';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { FormInput } from '@/pages/app/components/form';
import { Modal, Form, Button, Input, message, Alert } from 'antd';
import { CreateFolderPayload, DriveFolder } from '../types';
import { useCreateFolder } from '../hooks';

type CreateFolderModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (folder: DriveFolder) => void;
};

const CreateFolderModal: React.FC<CreateFolderModalProps> = ({ visible, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();

  const { createFolder, isLoading } = useCreateFolder(
    (folder) => {
      message.success(t('users.drive.folders.create-success'));
      form.resetFields();
      onClose();
      onSuccess?.(folder);
    },
    (error) => handleError(error),
  );

  useEffect(() => {
    if (visible) {
      form.resetFields();
      // Set default color if needed
      form.setFieldsValue({ color: '#4285F4' });
    }
  }, [visible, form]);

  const onFinish = (values: CreateFolderPayload) => {
    createFolder(values);
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title={t('users.drive.folders.create-title')}
      visible={visible}
      onCancel={handleCancel}
      destroyOnClose
      footer={[
        <Button key="back" onClick={handleCancel}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isLoading} onClick={() => form.submit()}>
          {t('users.drive.folders.create-button')}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Alert
          message={t('users.drive.folders.department-warning')}
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <FormInput
          name="name"
          label={t('users.drive.folders.name-label')}
          formItemProps={{ rules: [{ required: true, message: t('users.drive.folders.name-label') + ' is required' }] }}
          inputProps={{ size: 'large' }}
        />
        <Form.Item
          label={t('users.drive.folders.color-label')}
          shouldUpdate={(prevValues, curValues) => prevValues.color !== curValues.color}
        >
          {() => {
            const color = form.getFieldValue('color') || '#4285F4';
            return (
              <React.Fragment>
                <Form.Item name="color" style={{ display: 'none' }}>
                  <Input hidden id="color" />
                </Form.Item>
                <CustomColorPicker
                  form={form}
                  color={color}
                  property="color"
                  colors={[
                    '#EA4335',
                    '#9C27B0',
                    '#4285F4',
                    '#34A853',
                    '#FBBC04',
                    '#E38F8D',
                    '#E6A88A',
                    '#E2BE89',
                    '#DECF89',
                    '#C8D08F',
                    '#B3D392',
                    '#9ACCAA',
                    '#8EC9C3',
                    '#8BC2DD',
                    '#8FAFDE',
                    '#98A1E0',
                    '#AE98E1',
                    '#C19ADE',
                    '#D09DD5',
                    '#DB96C1',
                    '#DE96AB',
                    '#C09C89',
                    '#B29E8F',
                    '#9AA7B2',
                    '#AFA8A8',
                  ]}
                />
              </React.Fragment>
            );
          }}
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CreateFolderModal;
