import React from 'react';
import { Form, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import RemovableTag from '@/pages/app/components/RemovableTag';

export const ShiftTypeField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name="shyft_type" label={t('schedule.print.shyft-type')}>
      <Select
        mode="multiple"
        allowClear
        placeholder={t('schedule.print.shyft-type-placeholder')}
        tagRender={({ label, value, onClose }) => (
          <RemovableTag
            title={label as string}
            onRemove={() => onClose()}
            color={'#fff'}
            backgroundColor={value === 1 ? '#00A651' : value === 2 ? '#d96767' : '#a6a6a6'}
          />
        )}
      >
        <Select.Option value={1} key={`shyft_type_1`}>
          Shifts
        </Select.Option>
        <Select.Option value={2} key={`shyft_type_2`}>
          {t('schedule.print.shyft-type-absence')}
        </Select.Option>
        <Select.Option value={3} key={`shyft_type_3`}>
          {t('schedule.print.shyft-type-unavailability')}
        </Select.Option>
      </Select>
    </Form.Item>
  );
};
