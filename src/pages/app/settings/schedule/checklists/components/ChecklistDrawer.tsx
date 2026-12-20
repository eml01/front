import React, { FC, useEffect } from 'react';
import styled from 'styled-components';
import ChecklistDrawerItems from './ChecklistDrawerItems';
import { V4Checklist } from '../types';
import { useTranslation } from 'react-i18next';
import { FormInput } from '@/pages/app/components/form';
import { useWindowSize } from '@/hooks/use-window-size';
import { Button, Drawer, Form, Input, message } from 'antd';
import { useCreateChecklist, useUpdateChecklist } from '../hooks';

const { TextArea } = Input;

type ChecklistDrawerProps = {
  checklist: V4Checklist | undefined | null;
  onClose: () => void;
  className?: string;
};

const ChecklistDrawer: FC<ChecklistDrawerProps> = ({ checklist, onClose, className }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();
  const { drawerWidth } = useWindowSize();
  const { createChecklist, isLoading: createLoading } = useCreateChecklist(() => {
    onDrawerClose();
    message.success(t('settings.checklists.template-created'));
  });
  const { updateChecklist, isLoading: updateLoading } = useUpdateChecklist(checklist?.id || '', () => {
    onDrawerClose();
    message.success(t('settings.checklists.template-updated'));
  });

  useEffect(() => {
    form.setFieldsValue(checklist);
  }, [checklist]);

  const onFinish = (values: V4Checklist) => {
    const transformedValues = {
      ...values,
      items:
        values.items?.map((item) => {
          const meta = item.meta;
          if (meta && typeof meta === 'object') {
            return {
              ...item,
              meta: Object.values(meta).some((value) => value !== undefined && value !== null) ? meta : null,
            };
          }
          return item;
        }) || [],
    };

    if (checklist) {
      updateChecklist(transformedValues);
    } else {
      createChecklist(transformedValues);
    }
  };

  const onDrawerClose = () => {
    onClose();
    form.resetFields();
    form.setFieldsValue({ items: [] });
  };

  return (
    <Drawer
      title={t(checklist ? 'settings.checklists.update-template' : 'settings.checklists.create-template')}
      visible={checklist !== null}
      onClose={onDrawerClose}
      width={drawerWidth}
      className={className}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Button type="primary" danger onClick={onDrawerClose} size="large">
            {t('GLOBAL.CANCEL')}
          </Button>
          <Button
            type="primary"
            onClick={() => form.submit()}
            loading={createLoading || updateLoading}
            size="large"
          >
            {t('GLOBAL.SAVE')}
          </Button>
        </div>
      }
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <FormInput
          name="name"
          label={t('GLOBAL.NAME')}
          inputProps={{ size: 'large' }}
          formItemProps={{ rules: [{ required: true }] }}
        />
        <Form.Item name="description" label={t('GLOBAL.DESCRIPTION')}>
          <TextArea placeholder={t('GLOBAL.DESCRIPTION')} rows={4} />
        </Form.Item>
        <ChecklistDrawerItems label={t('settings.checklists.tasks')} name={'items'} />
      </Form>
    </Drawer>
  );
};

export const ChecklistDrawerStyled = styled(ChecklistDrawer)``;
