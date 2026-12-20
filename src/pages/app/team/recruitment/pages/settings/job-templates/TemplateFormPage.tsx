import Icon from '@/components/icon/Icon';
import { codeOfLangId, emptyJobContent } from '@/pages/app/team/recruitment/utils/jobForm';
import { EmploymentType, WorkMode } from '@/pages/app/team/recruitment/types';
import { TemplateTranslationPayload, TemplateWritePayload } from '@/pages/app/team/recruitment/types/jobTemplates';
import { JobContentValues } from '@/pages/app/team/recruitment/types/jobs';
import { useJobTemplate, useSaveJobTemplate } from '@/pages/app/team/recruitment/hooks/useJobTemplates';
import { usePipelines } from '@/pages/app/team/recruitment/hooks/usePipelines';
import { CONTENT_LANGUAGES, langIdOf } from '@/pages/app/team/recruitment/constants';
import { JobContentFields, Panel } from '@/pages/app/team/recruitment/components';
import { apiErrorMessage, applyFieldErrors } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect, FormSwitch } from '@/pages/app/components/form';
import { Alert, Button, Form, Select, Space, Spin, Steps, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import colors from '@/styles/colors';

const { Option } = Select;

type TemplateForm = {
  name: string;
  languageCode: string;
  title: string;
  employmentTypes: EmploymentType[];
  workMode?: WorkMode;
  defaultPipelineId?: string;
  isActive: boolean;
};

const TemplateFormPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const history = useHistory();
  const { url } = useRouteMatch();
  const { templateId } = useParams<{ templateId?: string }>();
  const isEditing = !!templateId;
  const listBase = url.replace(/\/(new|[^/]+\/edit)$/, '');

  const EMPLOYMENT_TYPES: EmploymentType[] = [
    'full_time',
    'part_time',
    'student',
    'flexi',
    'freelance',
    'intern',
    'seasonal',
  ];
  const WORK_MODES: WorkMode[] = ['on_site', 'hybrid', 'remote'];
  const STEP_COUNT = 3;

  const { data: template, isLoading, isError } = useJobTemplate(isEditing ? templateId : undefined);
  const saveMutation = useSaveJobTemplate(templateId, template?.translationId ?? null);
  const { data: pipelines } = usePipelines();

  const [form] = Form.useForm<TemplateForm>();
  const [step, setStep] = useState(0);
  const [content, setContent] = useState<JobContentValues>(emptyJobContent());

  useEffect(() => {
    if (!template) return;
    form.setFieldsValue({
      name: template.name ?? '',
      languageCode: codeOfLangId(template.languageId),
      title: template.title ?? '',
      employmentTypes: template.employmentTypes ?? [],
      workMode: template.workMode,
      defaultPipelineId: template.defaultPipelineId ?? undefined,
      isActive: template.isActive ?? true,
    });
    setContent({
      description: template.description ?? '',
      requirements: template.requirements ?? '',
      responsibilities: template.responsibilities ?? '',
      benefits: template.benefits ?? '',
      conclusion: template.conclusion ?? '',
    });
  }, [template, form]);

  const steps = [t('JOBS.STEP_BASICS'), t('JOBS.STEP_CONTENT'), t('JOBS.STEP_PIPELINE')];

  const handleSave = () => {
    const values = form.getFieldsValue(true);
    if (!values.name?.trim() || !values.title?.trim()) {
      setStep(0);
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    const meta: TemplateWritePayload = {
      name: values.name.trim(),
      employmentTypes: values.employmentTypes ?? [],
      workMode: values.workMode,
      defaultPipelineId: values.defaultPipelineId ?? null,
      isActive: values.isActive,
    };
    const translation: TemplateTranslationPayload = {
      languageId: langIdOf(values.languageCode),
      title: values.title.trim(),
      description: content.description || null,
      requirements: content.requirements || null,
      responsibilities: content.responsibilities || null,
      benefits: content.benefits || null,
      conclusion: content.conclusion || null,
    };
    saveMutation.mutate(
      { meta, translation },
      {
        onSuccess: () => history.push(listBase),
        onError: (e) => {
          applyFieldErrors(form, e);
          message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
        },
      },
    );
  };

  if (isEditing && isLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (isEditing && (isError || !template)) {
    return (
      <div className={className}>
        <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </div>
    );
  }

  return (
    <div className={className}>
      <Button className="back-button" type="link" icon={<Icon icon={['fas', 'arrow-left']} />} onClick={() => history.push(listBase)}>
        {t('SETTINGS.NAV.JOB_TEMPLATES')}
      </Button>

      <h1 className="page-title">{isEditing ? t('SETTINGS.JOB_TEMPLATES.EDIT') : t('SETTINGS.JOB_TEMPLATES.NEW')}</h1>

      <Panel padding="28px 32px">
        <Steps className="steps" current={step} size="small" labelPlacement="vertical">
          {steps.map((label) => (
            <Steps.Step key={label} title={label} />
          ))}
        </Steps>

        <Form
          form={form}
          layout="vertical"
          initialValues={{ languageCode: CONTENT_LANGUAGES[0].code, employmentTypes: [], isActive: true }}
        >
          {step === 0 && (
            <>
              <FormInput name="name" label={t('SETTINGS.JOB_TEMPLATES.NAME')} required />
              <FormSelect
                name="languageCode"
                label={t('JOBS.FORM.LANGUAGE')}
                required
                selectProps={{ allowClear: false }}
              >
                {CONTENT_LANGUAGES.map((l) => (
                  <Option key={l.code} value={l.code}>
                    {l.label}
                  </Option>
                ))}
              </FormSelect>
              <FormInput name="title" label={t('JOBS.FORM.TITLE')} required />
              <FormSelect
                name="employmentTypes"
                label={t('JOBS.FORM.EMPLOYMENT_TYPES')}
                selectProps={{ mode: 'multiple' }}
              >
                {EMPLOYMENT_TYPES.map((e) => (
                  <Option key={e} value={e}>
                    {t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`)}
                  </Option>
                ))}
              </FormSelect>
              <FormSelect name="workMode" label={t('JOBS.FORM.WORK_MODE')}>
                {WORK_MODES.map((w) => (
                  <Option key={w} value={w}>
                    {t(`WORK_MODE.${w.toUpperCase()}`)}
                  </Option>
                ))}
              </FormSelect>
              <FormSwitch name="isActive" label={t('COMMON.ACTIVE')} />
            </>
          )}

          {step === 1 && (
            <JobContentFields
              values={content}
              onField={(key, value) => setContent((prev) => ({ ...prev, [key]: value }))}
            />
          )}

          {step === 2 && (
            <FormSelect name="defaultPipelineId" label={t('JOBS.FORM.PIPELINE')}>
              {(pipelines ?? []).map((p) => (
                <Option key={p.id} value={p.id}>
                  {p.name}
                </Option>
              ))}
            </FormSelect>
          )}
        </Form>

        <div className="form-footer">
          <div>
            {step > 0 && <Button onClick={() => setStep((s) => Math.max(0, s - 1))}>{t('COMMON.BACK')}</Button>}
          </div>
          <Space>
            <Button onClick={() => history.push(listBase)}>{t('COMMON.CANCEL')}</Button>
            {step < STEP_COUNT - 1 ? (
              <Button type="primary" onClick={() => setStep((s) => Math.min(STEP_COUNT - 1, s + 1))}>
                {t('COMMON.NEXT')}
              </Button>
            ) : (
              <Button type="primary" loading={saveMutation.isLoading} onClick={handleSave}>
                {t('COMMON.SAVE')}
              </Button>
            )}
          </Space>
        </div>
      </Panel>
    </div>
  );
};

const TemplateFormPageStyled = styled(TemplateFormPage)`
  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .error-alert {
    margin-top: 16px;
  }

  && .back-button {
    padding-left: 0;
    margin-bottom: 8px;
  }

  .page-title {
    font-size: 24px;
    font-weight: 800;
    margin: 0 0 22px;
  }

  .steps {
    margin-bottom: 24px;
  }

  .form-footer {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid ${colors.greyLight};
  }
`;

export default TemplateFormPageStyled;
