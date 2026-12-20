import React, { FC, useEffect } from 'react';
import CustomColorPicker from '@/pages/app/components/CustomColorPicker';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { FormInput } from '@/pages/app/components/form';
import { Modal, Form, Button, Input, message } from 'antd';
import { V4CreateTagPayload } from '../settings/schedule/tags/types';
import { useCreateTag, useRefetchTags } from '@/pages/app/settings/schedule/tags/hooks';

type ModalCreateTagProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: (tagId: string) => void;
  defaultName?: string;
};

const ModalCreateTag: FC<ModalCreateTagProps> = ({ visible, onClose, onSuccess, defaultName }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();
  const refetch = useRefetchTags();

  useEffect(() => {
    if (visible && defaultName) {
      form.setFieldsValue({ label: defaultName });
    }
  }, [visible, defaultName, form]);

  const { createTag, isLoading } = useCreateTag(
    (tag) => {
      message.success(t('tags.success-create'));
      form.resetFields();
      refetch(() => {
        onClose();
        onSuccess(tag.id);
      });
    },
    (error) => handleError(error),
  );

  const onFinish = (values: V4CreateTagPayload) => {
    createTag(values);
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title={t('tags.create')}
      visible={visible}
      onCancel={handleCancel}
      destroyOnClose
      footer={[
        <Button key="back" onClick={handleCancel}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isLoading} onClick={() => form.submit()}>
          {t('GLOBAL.CREATE')}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <FormInput
          name="label"
          label={t('GLOBAL.NAME')}
          formItemProps={{ rules: [{ required: true }] }}
          inputProps={{ size: 'large', maxLength: 10 }}
        />
        <FormInput
          name={'slug'}
          label={t('tags.slug')}
          formItemProps={{
            rules: [
              {
                pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                message: t('tags.slug-validation'),
              },
            ],
          }}
          inputProps={{ size: 'large', maxLength: 20, minLength: 1 }}
        />
        <Form.Item
          label={t('GLOBAL.COLOR')}
          rules={[{ required: true }]}
          shouldUpdate={(prevValues, curValues) => prevValues.color !== curValues.color}
        >
          {() => {
            const color = form.getFieldValue('color');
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

export default ModalCreateTag;
