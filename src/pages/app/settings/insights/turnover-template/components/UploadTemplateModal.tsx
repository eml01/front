import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Button, Form, Input, Modal, Select, Upload } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { RcFile } from 'antd/lib/upload';
import React, { FC, useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useTurnoverTemplateUpload } from '../hooks';
import { UploadTemplatePayload } from '../types';

type UploadTemplateModalProps = {
  isVisible: boolean;
  sectionEnabled: boolean;
  onVisibilityChange: (newVisibility: boolean) => void;
  className?: string;
};

const UploadTemplateModal: FC<UploadTemplateModalProps> = ({
  className,
  isVisible,
  onVisibilityChange,
  sectionEnabled,
}) => {
  const [form] = useForm();
  const { t } = useTranslation();
  const {
    state: { sections, features, featuresContext },
  } = useContext(AppContext);

  const { uploadTemplate, isLoading } = useTurnoverTemplateUpload(() => onVisibilityChange(false));
  const [file, setFile] = useState<RcFile | null>(null);

  const onFinish = (values: UploadTemplatePayload) => {
    if (!file) {
      return;
    }

    uploadTemplate({ ...values, file });
  };

  const onDownloadExample = () => {
    const link = document.createElement('a');
    link.href = `${process.env.REACT_APP_APP_URL}/turnover-templates-example.xlsx`;
    link.download = 'turnover-templates-example.xlsx';
    link.click();
  };

  return (
    <Modal
      className={className}
      visible={isVisible}
      maskClosable
      title={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.IMPORT_FROM_FILE')}
      okText={t('GLOBAL.CREATE')}
      confirmLoading={isLoading}
      onOk={() => form.submit()}
      cancelButtonProps={{ danger: true }}
      onCancel={() => {
        form.resetFields();
        onVisibilityChange(false);
      }}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item
          name="name"
          label={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATE_NAME')}
          rules={[{ required: true }]}
        >
          <Input placeholder={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.TEMPLATE_NAME')} size="large" allowClear />
        </Form.Item>
        {hasFeature(features, FeatureSlug.SECTIONS) && sectionEnabled && (
          <Form.Item name="sectionId" label={t('GLOBAL.SECTION')} rules={[{ required: true }]}>
            <Select
              size={'large'}
              allowClear={true}
              options={sections.map((s) => ({ value: s.id, label: s.name })) as any}
              placeholder={t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.SELECT_PLACEHOLDER')}
            />
          </Form.Item>
        )}
        <Form.Item name="file" label={t('GLOBAL.FILE')} rules={[{ required: true }]}>
          <Upload.Dragger
            maxCount={1}
            multiple={false}
            onRemove={() => setFile(null)}
            beforeUpload={(file: RcFile) => {
              setFile(file);
              return false;
            }}
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          >
            <p className="ant-upload-text">{t('UPLOAD.DRAGGER.TEXT')}</p>
          </Upload.Dragger>
        </Form.Item>
        <Button
          block
          type="primary"
          size="large"
          onClick={onDownloadExample}
          style={{ backgroundColor: colors.blueLightPastel, borderColor: colors.blueLightPastel }}
        >
          {t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.DOWNLOAD_EXAMPLE_FILE')}
        </Button>
      </Form>
    </Modal>
  );
};

export const UploadTemplateModalStyled = styled(UploadTemplateModal)``;
