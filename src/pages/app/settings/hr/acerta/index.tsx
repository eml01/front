import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Form, message, Select, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../components/FormActions';
import { UpdateAcertaSettingsPayload } from './types';
import { useAcertaOptions, useAcertaSettings, useUpdateAcertaSettings } from './hooks';

type HrAcertaProps = {
  className?: string;
}

const HrAcerta: React.FC<HrAcertaProps> = ({ className }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<UpdateAcertaSettingsPayload>();
  const [formHasChanged, setFormHasChanged] = useState(false);

  const { settings, isLoading: isLoadingSettings } = useAcertaSettings();
  const { jointCommittees, isLoading: isLoadingOptions } = useAcertaOptions();
  const { updateAcertaSettings, isLoading: isSaving } = useUpdateAcertaSettings();

  useEffect(() => {
    if (settings) {
      form.setFieldsValue({
        jointCommitteeDefault: settings.jointCommitteeDefault ?? null,
      });
    }
  }, [settings]);

  const onFinish = (values: UpdateAcertaSettingsPayload) => {
    updateAcertaSettings(
      { jointCommitteeDefault: values.jointCommitteeDefault ?? null },
      {
        onSuccess: () => {
          message.success(t('settings.acerta.settings-saved'));
          setFormHasChanged(false);
        },
        onError: (error: any) => {
          const serverErrors = error?.response?.errors;
          if (serverErrors) {
            form.setFields(
              Object.entries(serverErrors).map(([name, errors]) => ({
                name,
                errors: Array.isArray(errors) ? (errors as string[]) : [errors as string],
              })),
            );
          } else {
            handleError(error);
          }
        },
      },
    );
  };

  const onReset = () => {
    form.resetFields();
    if (settings) {
      form.setFieldsValue({
        jointCommitteeDefault: settings.jointCommitteeDefault ?? null,
      });
    }
    setFormHasChanged(false);
  };

  return (
    <div className={className}>
      <h2>Acerta</h2>
      <Spin spinning={isLoadingSettings}>
        <Form
          form={form}
          layout="vertical"
          size="large"
          onFinish={onFinish}
          onValuesChange={() => setFormHasChanged(true)}
          style={{ backgroundColor: 'white', borderRadius: 10, padding: '10px 25px' }}
        >
          <div className="setting-row">
            <div className="setting-text">
              <p className="setting-label">{t('settings.acerta.joint-committee-default.label')}</p>
              <span className="setting-description">
                {t('settings.acerta.joint-committee-default.description')}
              </span>
            </div>
            <Form.Item name="jointCommitteeDefault" style={{ margin: 0, minWidth: 280 }}>
              <Select
                placeholder={t('settings.acerta.joint-committee-default.placeholder')}
                loading={isLoadingOptions}
                options={jointCommittees.map((jc) => ({ label: jc.label, value: jc.id }))}
                showSearch
                optionFilterProp="label"
                allowClear
              />
            </Form.Item>
          </div>
          <FormActions saving={isSaving} active={formHasChanged} onReset={onReset} />
        </Form>
      </Spin>
    </div>
  );
};

export default styled(HrAcerta)`
  h2 {
    margin-bottom: 15px;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin: 10px 0;
  }

  .setting-text {
    display: flex;
    flex-direction: column;
  }

  .setting-label {
    margin: 0;
    font-weight: 500;
  }

  .setting-description {
    color: ${colors.grey};
    margin-right: 10px;
  }
`;
