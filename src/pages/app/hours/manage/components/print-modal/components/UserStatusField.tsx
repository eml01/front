import React, { FC, useContext } from 'react';
import AppContext from '@/pages/app/context';
import RemovableTag from '@/pages/app/components/RemovableTag';
import { Form, Select } from 'antd';
import { useTranslation } from 'react-i18next';

type UserStatusProps = {
  onChange: (newValues: string[]) => void;
};

export const UserStatusField: FC<UserStatusProps> = ({ onChange }) => {
  const { t } = useTranslation();
  const {
    state: { userCategories },
  } = useContext(AppContext);

  return (
    <Form.Item name="user_status" label={t('schedule.print.user-status')}>
      <Select
        mode="multiple"
        allowClear
        maxTagCount={3}
        placeholder={t('schedule.print.user-status-placeholder')}
        suffixIcon={<i className="icon-search" />}
        onChange={(value) => onChange(value)}
        tagRender={({ label, value, onClose }) => {
          const userCategory = userCategories.find((c) => c.id === value);
          return (
            <RemovableTag
              title={label as string}
              color={value === 'all' ? '#fff' : null}
              backgroundColor={userCategory?.background || '#c6c6c6'}
              onRemove={() => onClose()}
            />
          );
        }}
      >
        <Select.Option value="all" key={`user_category_all`}>
          {t('schedule.print.user-status-all')}
        </Select.Option>
        {userCategories.map((category) => (
          <Select.Option value={category.id!} key={`user_category_${category.id}`}>
            {category.name}
          </Select.Option>
        ))}
      </Select>
    </Form.Item>
  );
};
