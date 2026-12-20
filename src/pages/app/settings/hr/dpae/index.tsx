import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError } from '@/utils';
import { Form, Input, Switch } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import SettingsForm from '../../components/SettingsForm';

type HrDpaeProps = {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const HrDpae: React.FC<HrDpaeProps> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const urssafEnabled = Form.useWatch(['dpae_settings', 'urssaf_enabled'], form) ?? false;

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  const elements = [
    {
      title: t('dpae.settings.title'),
      visible: true,
    },
  ];

  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('dpae.settings.urssaf-enabled.label'),
          description: t('dpae.settings.urssaf-enabled.description'),
          name: ['dpae_settings', 'urssaf_enabled'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.dpae_settings?.urssaf_enabled} />,
          show: true,
        },
        {
          label: t('dpae.settings.dpae-automatic.label'),
          description: t('dpae.settings.dpae-automatic.description'),
          name: ['dpae_settings', 'dpae_automatic'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.dpae_settings?.dpae_automatic} />,
          show: urssafEnabled,
        },
        {
          label: t('dpae.settings.siret.label'),
          description: t('dpae.settings.siret.description'),
          name: ['dpae_settings', 'siret'],
          style: { margin: 0, minWidth: 220 },
          element: <Input placeholder={t('dpae.settings.siret.placeholder')} maxLength={14} />,
          rules: [
            () => ({
              validator(_: unknown, value: string) {
                if (!urssafEnabled) {
                  return Promise.resolve();
                }
                if (!value) {
                  return Promise.reject(new Error(t('dpae.settings.siret.required')));
                }
                if (value.length !== 14) {
                  return Promise.reject(new Error(t('dpae.settings.siret.length')));
                }
                return Promise.resolve();
              },
            }),
          ],
          show: urssafEnabled,
        },
        {
          label: t('dpae.settings.ape-code.label'),
          description: t('dpae.settings.ape-code.description'),
          name: ['dpae_settings', 'ape_code'],
          style: { margin: 0, minWidth: 220 },
          element: <Input placeholder={t('dpae.settings.ape-code.placeholder')} maxLength={6} />,
          rules: [
            () => ({
              validator(_: unknown, value: string) {
                if (!urssafEnabled) {
                  return Promise.resolve();
                }
                if (!value) {
                  return Promise.reject(new Error(t('dpae.settings.ape-code.required')));
                }
                if (!/^[0-9]{4}[A-Za-z]$/.test(value.replace(/[^0-9A-Za-z]/g, ''))) {
                  return Promise.reject(new Error(t('dpae.settings.ape-code.invalid')));
                }
                return Promise.resolve();
              },
            }),
          ],
          show: urssafEnabled,
        },
        {
          label: t('dpae.settings.urssaf-code.label'),
          description: t('dpae.settings.urssaf-code.description'),
          name: ['dpae_settings', 'urssaf_code'],
          style: { margin: 0, minWidth: 220 },
          element: <Input placeholder={t('dpae.settings.urssaf-code.placeholder')} />,
          show: urssafEnabled,
        },
        {
          label: t('dpae.settings.health-service-code.label'),
          description: t('dpae.settings.health-service-code.description'),
          name: ['dpae_settings', 'health_service_code'],
          style: { margin: 0, minWidth: 220 },
          element: <Input placeholder={t('dpae.settings.health-service-code.placeholder')} maxLength={3} />,
          show: urssafEnabled,
        },
      ],
    ],
  ];

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    form.setFieldsValue(currentSettings);
  };

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  const onFinish = (values: IDepartmentSettings) => {
    setLoading(true);
    updateCurrentSettings(values)
      .then(() => {})
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className={className}>
      <h2>{t('dpae.title')}</h2>
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={loading}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChanged}
      />
    </div>
  );
};

export default styled(HrDpae)``;
