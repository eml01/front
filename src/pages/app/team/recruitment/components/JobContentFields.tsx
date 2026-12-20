import { JobContentValues } from '@/pages/app/team/recruitment/types/jobs';
import { Form } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import RichTextEditor from './RichTextEditor';

type Props = {
  values: JobContentValues;
  onField: (key: keyof JobContentValues, value: string) => void;
  errProps?: (name: string) => { validateStatus?: 'error'; help?: string };
  className?: string;
};

// The five sections a job description is written in, in reading order. Each
// carries a hint telling the author what belongs in it.
const SECTIONS: { key: keyof JobContentValues; label: string; hint: string }[] = [
  { key: 'description', label: 'JOBS.FORM.INTRODUCTION', hint: 'JOBS.FORM.HINTS.INTRODUCTION' },
  { key: 'responsibilities', label: 'JOBS.FORM.RESPONSIBILITIES', hint: 'JOBS.FORM.HINTS.RESPONSIBILITIES' },
  { key: 'requirements', label: 'JOBS.FORM.REQUIREMENTS', hint: 'JOBS.FORM.HINTS.REQUIREMENTS' },
  { key: 'benefits', label: 'JOBS.FORM.BENEFITS', hint: 'JOBS.FORM.HINTS.BENEFITS' },
  { key: 'conclusion', label: 'JOBS.FORM.CONCLUSION', hint: 'JOBS.FORM.HINTS.CONCLUSION' },
];

const JobContentFields: React.FC<Props> = ({ values, onField, errProps, className }) => {
  const { t } = useTranslation('recruitment');
  const err = (name: string) => (errProps ? errProps(name) : {});

  return (
    <div className={className}>
      {SECTIONS.map((section) => (
        <Form.Item key={section.key} label={t(section.label)} {...err(section.key)}>
          <RichTextEditor
            value={values[section.key]}
            onChange={(html) => onField(section.key, html)}
            placeholder={t(section.hint)}
          />
        </Form.Item>
      ))}
    </div>
  );
};

const JobContentFieldsStyled = styled(JobContentFields)`
  /* Section labels follow the design: small, semibold, grey-500. */
  .ant-form-item-label > label {
    font-size: 12px;
    font-weight: 600;
    color: #51657a;
    height: auto;
  }

  .ant-form-item-label {
    padding-bottom: 7px;
  }

  .ant-form-item {
    margin-bottom: 22px;
  }
`;

export default JobContentFieldsStyled;
