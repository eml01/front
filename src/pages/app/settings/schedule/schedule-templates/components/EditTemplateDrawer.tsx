import React, { FC, useEffect } from 'react';
import styled from 'styled-components';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useUpdateShiftTemplate } from '../hooks';
import { useAppState } from '@/hooks/use-app-state';
import { Button, Drawer, Form, message } from 'antd';
import { FormInput, FormSelect } from '@/pages/app/components/form';
import { V4ShiftTemplateResponse, V4UpdateShiftTemplatePayload } from '../types';

type EditTemplateDrawerProps = {
  template: V4ShiftTemplateResponse | null;
  onClose: () => void;
  className?: string;
};

const EditTemplateDrawer: FC<EditTemplateDrawerProps> = ({ template, onClose, className }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();
  const { sections } = useAppState();

  const { updateShiftTemplate, isLoading } = useUpdateShiftTemplate(
    () => {
      message.success(t('WEEK_TEMPLATES.MESSAGE_SAVING_SUCCESS'));
      handleClose();
    },
    (error) => handleError(error),
  );

  const onFinish = (values: V4UpdateShiftTemplatePayload) => {
    updateShiftTemplate({
      templateId: template!.id,
      payload: {
        name: values.name,
        sectionId: values.sectionId,
      },
    });
  };

  useEffect(() => {
    if (template) {
      form.setFieldsValue({
        name: template.name,
        sectionId: template.sectionId,
      });
    }
  }, [template, form]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title={t('GLOBAL.EDIT')}
      width={530}
      onClose={handleClose}
      className={className}
      visible={template !== null}
    >
      <Form form={form} layout="vertical" onFinish={onFinish} size="large">
        <FormInput
          name="name"
          label={t('GLOBAL.NAME')}
          formItemProps={{ rules: [{ required: true }] }}
        />
        <FormSelect
          name="sectionId"
          label={t('GLOBAL.SECTION')}
          selectProps={{
            allowClear: false,
            options: [{ id: null, name: t('GLOBAL.NO_SECTION') }, ...sections].map((section) => ({
              value: section.id!,
              label: section.name,
            })),
          }}
          children={null}
        />
        <div className={`actions-container ${className}`}>
          <div className="actions">
            <Button type="primary" danger onClick={handleClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export const EditTemplateDrawerStyled = styled(EditTemplateDrawer)``;
