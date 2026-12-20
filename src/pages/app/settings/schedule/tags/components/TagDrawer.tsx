import React, { FC, useEffect } from 'react';
import styled from 'styled-components';
import CustomColorPicker from '@/pages/app/components/CustomColorPicker';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useCreateTag, useUpdateTag } from '../hooks';
import { FormInput } from '@/pages/app/components/form';
import { Button, Drawer, Form, Input, message } from 'antd';
import { V4TagsResponse } from '@/pages/app/components/types';
import { V4CreateTagPayload, V4UpdateTagPayload } from '../types';

type TagDrawerProps = {
  tag: V4TagsResponse | undefined | null;
  onClose: () => void;
  className?: string;
};

const TagDrawer: FC<TagDrawerProps> = ({ tag, onClose, className }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();

  const { createTag } = useCreateTag(
    () => {
      message.success(t('tags.success-create'));
      handleClose();
    },
    (error) => handleError(error),
  );
  const { updateTag } = useUpdateTag(
    tag?.id || '',
    () => {
      message.success(t('tags.success-update'));
      handleClose();
    },
    (error) => handleError(error),
  );

  const onFinish = (values: V4CreateTagPayload | V4UpdateTagPayload) => {
    if (tag === undefined) {
      createTag(values);
    } else {
      updateTag({ ...values, slug: tag?.slugSet || values.slug === tag?.slug ? null : values.slug });
    }
  };

  useEffect(() => {
    if (tag) {
      form.setFieldsValue(tag);
    }
  }, [tag]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title={tag === undefined ? t('tags.create') : t('tags.edit')}
      width={530}
      onClose={handleClose}
      className={className}
      visible={tag !== null}
    >
      <Form form={form} layout={'vertical'} onFinish={onFinish}>
        <FormInput
          name={'label'}
          label={t('GLOBAL.NAME')}
          formItemProps={{ rules: [{ required: true }] }}
          inputProps={{ size: 'large', maxLength: 10, minLength: 1 }}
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
          inputProps={{ size: 'large', maxLength: 20, minLength: 1, disabled: tag?.slugSet }}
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
        <div className={`actions-container ${className}`}>
          <div className="actions">
            <Button type="primary" danger onClick={handleClose} size="large">
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" size="large">
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export const TagDrawerStyled = styled(TagDrawer)``;
