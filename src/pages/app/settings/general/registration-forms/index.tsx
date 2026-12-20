import AppContext from '@/pages/app/context';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError } from '@/utils';
import { Form, Switch } from 'antd';
import TextArea from 'antd/es/input/TextArea';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import CalloutStyled from '../../components/Callout';
import SettingsForm from '../../components/SettingsForm';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings | null;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const GeneralRegistrationForms: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  const elements = [
    {
      title: t('SETTINGS.ACCOUNT.GENERAL.TITLES.GENERAL'),
      visible: true,
    },
    {
      title: t('SETTINGS.ACCOUNT.REGISTRATION.TITLES.FORM_DATA'),
      visible: true,
    },
  ];
  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.GENERAL.REGISTRATION_FORMS.ACTIVATE_FORM.LABEL'),
          description: t('SETTINGS.GENERAL.REGISTRATION_FORMS.ACTIVATE_FORM.DESCRIPTION'),
          name: ['subscribe', 'subscribe_active'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Switch
              defaultChecked={
                currentSettings?.['subscribe'] && currentSettings?.['subscribe'].subscribe_active ? true : false
              }
            />
          ),
          show: true,
          showCallout: true,
          callout: (
            <CalloutStyled>
              <span>
                {t('SETTINGS.ACCOUNT.REGISTRATION.ACTIVATION_MESSAGE')}
                <a href={`${process.env.REACT_APP_APP_URL}/subscribe/${activeDepartment?.publicUrl}`}>
                  {process.env.REACT_APP_APP_URL}/subscribe/{activeDepartment?.publicUrl}
                </a>
              </span>
            </CalloutStyled>
          ),
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.GENERAL.REGISTRATION_FORMS.FORM_TITLE.LABEL'),
          description: t('SETTINGS.GENERAL.REGISTRATION_FORMS.FORM_TITLE.DESCRIPTION'),
          name: ['subscribe', 'subscribe_title'],
          style: { margin: 0 },
          element: <TextArea rows={2} style={{ marginTop: 15 }} />,
          elementBelow: true,
          show: true,
        },
        {
          label: t('SETTINGS.GENERAL.REGISTRATION_FORMS.FORM_DESCRIPTION.LABEL'),
          description: t('SETTINGS.GENERAL.REGISTRATION_FORMS.FORM_DESCRIPTION.DESCRIPTION'),
          name: ['subscribe', 'subscribe_content'],
          style: { margin: 0 },
          element: <TextArea rows={4} style={{ marginTop: 15 }} />,
          elementBelow: true,
          show: true,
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

  const onFinish = (values: any) => {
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
      <h2>{t('SETTINGS.GENERAL.REGISTRATION_FORMS.TITLE')}</h2>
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

export default styled(GeneralRegistrationForms)``;
