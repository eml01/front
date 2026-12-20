import RemovableTag from '@/pages/app/components/RemovableTag';
import AppContext from '@/pages/app/context';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Form, Select } from 'antd';
import React, { FC, useContext } from 'react';
import { useTranslation } from 'react-i18next';

type SectionsFieldProps = {
  onChange: (newValues: string[]) => void;
};

export const SectionsField: FC<SectionsFieldProps> = ({ onChange }) => {
  const {
    state: { features, featuresContext, sections },
  } = useContext(AppContext);
  const { t } = useTranslation();

  // the feature can be enabled on an account that never created a section, and an empty picker
  // is only confusing
  if (!hasFeature(features, FeatureSlug.SECTIONS) || sections.length === 0) {
    return null;
  }

  return (
    <Form.Item name="sections" label={t('schedule.print.sections')}>
      <Select
        mode="multiple"
        allowClear
        maxTagCount={3}
        placeholder={t('schedule.print.sections-placeholder')}
        suffixIcon={<i className="icon-search" />}
        onChange={(value) => onChange(value)}
        tagRender={({ label, value, onClose }) => {
          const section = sections.find((s) => s.id === value);
          return (
            <RemovableTag
              title={label as string}
              color={value === 'all' ? '#fff' : null}
              backgroundColor={section?.background || '#c6c6c6'}
              onRemove={() => onClose()}
            />
          );
        }}
      >
        <Select.Option value="all" key={`section_all`}>
          {t('schedule.print.sections-all')}
        </Select.Option>
        {sections.map((section) => (
          <Select.Option value={section.id!} key={`section_${section.id}`}>
            {section.name}
          </Select.Option>
        ))}
      </Select>
    </Form.Item>
  );
};
