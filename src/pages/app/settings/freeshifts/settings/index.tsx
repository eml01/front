import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError } from '@/utils';
import { Form, Switch } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import SettingsForm from '../../components/SettingsForm';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings | null;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const FreeShiftsSettings: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  const elements = [
    {
      title: t('GLOBAL.GENERAL'),
      visible: true,
    },
  ];
  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.FREESHIFTS.SETTINGS.ACTIVATE_SHIFTS_MARKET.LABEL'),
          description: t('SETTINGS.FREESHIFTS.SETTINGS.ACTIVATE_SHIFTS_MARKET.DESCRIPTION'),
          name: ['schedule', 'shyfts_market'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.schedule?.shyfts_market} />,
          show: true,
        },
        {
          label: t('SETTINGS.FREESHIFTS.SETTINGS.GROUP_SAME_SHIFTS.LABEL'),
          description: t('SETTINGS.FREESHIFTS.SETTINGS.GROUP_SAME_SHIFTS.DESCRIPTION'),
          name: ['schedule', 'shift_grouping'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.schedule?.shift_grouping} />,
          show: true,
        },
        {
          label: t('SETTINGS.FREESHIFTS.SETTINGS.COUNT_FREESHIFTS.LABEL'),
          description: t('SETTINGS.FREESHIFTS.SETTINGS.COUNT_FREESHIFTS.DESCRIPTION'),
          name: ['schedule', 'count_free_shift_in_head_count'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.schedule?.count_free_shift_in_head_count} />,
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
      <h2>{t('SETTINGS.FREESHIFTS.SETTINGS.TITLE')}</h2>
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

export default styled(FreeShiftsSettings)``;
