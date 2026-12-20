import RemovableTag from '@/pages/app/components/RemovableTag';
import AppContext from '@/pages/app/context';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Form, Select } from 'antd';
import React, { FC, useContext } from 'react';
import { useTranslation } from 'react-i18next';

type SkillsFieldProps = {
  onchange: (newValues: string[]) => void;
};

export const SkillsField: FC<SkillsFieldProps> = ({ onchange }) => {
  const { t } = useTranslation();
  const {
    state: { skills, features, featuresContext },
  } = useContext(AppContext);

  if (!hasFeature(features, FeatureSlug.SKILLS) || skills?.length === 0) {
    return null;
  }

  return (
    <Form.Item name="skills" label={t('schedule.print.skills')}>
      <Select
        mode="multiple"
        allowClear
        maxTagCount={3}
        placeholder={t('schedule.print.skills-placeholder')}
        suffixIcon={<i className="icon-search" />}
        onChange={(value) => onchange(value)}
        tagRender={({ label, value, onClose }) => {
          const skill = skills.find((s) => s.id === value);
          return (
            <RemovableTag
              title={label as string}
              backgroundColor={skill?.background || '#c6c6c6'}
              color={value === 'all' ? '#fff' : null}
              onRemove={() => onClose()}
            />
          );
        }}
      >
        <Select.Option value="all" key={`skill_all`}>
          {t('schedule.print.skills-all')}
        </Select.Option>
        {skills.map((skill) => (
          <Select.Option value={skill.id!} key={`skill_${skill.id}`}>
            {skill.name}
          </Select.Option>
        ))}
      </Select>
    </Form.Item>
  );
};
