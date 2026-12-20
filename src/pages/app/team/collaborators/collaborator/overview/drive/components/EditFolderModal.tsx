import React, { useEffect } from 'react';
import CustomColorPicker from '@/pages/app/components/CustomColorPicker';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { FormInput } from '@/pages/app/components/form';
import { Modal, Form, Button, Input, message } from 'antd';
import { DriveFolder, UpdateFolderPayload } from '../types';
import { useUpdateFolder } from '../hooks';

type EditFolderModalProps = {
  visible: boolean;
  onClose: () => void;
  folder: DriveFolder | null;
  onSuccess: (folder: DriveFolder) => void;
};

const EditFolderModal: React.FC<EditFolderModalProps> = ({ visible, onClose, folder, onSuccess }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();

  const { updateFolder, isLoading } = useUpdateFolder(
    folder?.id || '',
    (updatedFolder) => {
      message.success(t('users.drive.folders.update-success'));
      form.resetFields();
      onClose();
      onSuccess(updatedFolder);
    },
    (error) => handleError(error),
  );

  useEffect(() => {
    if (visible && folder) {
      form.setFieldsValue({
        name: folder.name,
        color: folder.color || '#4285F4',
      });
    }
  }, [visible, folder, form]);

  const onFinish = (values: UpdateFolderPayload) => {
    if (folder) {
      updateFolder(values);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  if (!folder) {
    return null;
  }

  return (
    <Modal
      title={t('users.drive.folders.edit-title')}
      visible={visible}
      onCancel={handleCancel}
      destroyOnClose
      footer={[
        <Button key="back" onClick={handleCancel}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isLoading} onClick={() => form.submit()}>
          {t('GLOBAL.SAVE')}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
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
            const color = form.getFieldValue('color') || folder.color || '#4285F4';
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

export default EditFolderModal;
