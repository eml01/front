import Icon from '@/components/icon/Icon';
import { LangContent } from '@/pages/app/team/recruitment/types/jobs';
import { codeOfLangId, emptyLangContent } from '@/pages/app/team/recruitment/utils/jobForm';
import { EmploymentType, WorkMode } from '@/pages/app/team/recruitment/types';
import { JobWritePayload } from '@/pages/app/team/recruitment/types/jobs';
import { useCreateJob, useJob, useUpdateJob } from '@/pages/app/team/recruitment/hooks/useJobs';
import { usePipelines } from '@/pages/app/team/recruitment/hooks/usePipelines';
import { useInterviewers } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { CONTENT_LANGUAGES, langIdOf } from '@/pages/app/team/recruitment/constants';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { JobContentFields, Panel } from '@/pages/app/team/recruitment/components';
import { Alert, Button, Checkbox, Form, Input, InputNumber, Select, Space, Spin, Steps, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import colors from '@/styles/colors';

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

// Three steps: with a single pipeline per department there is nothing to
// pick, so the job silently uses the default one.
const STEP_COUNT = 3;

const FIELD_STEP: Record<string, number> = {
  title: 0,
  employmentTypes: 0,
  workMode: 0,
  languageId: 0,
  description: 1,
  requirements: 1,
  responsibilities: 1,
  benefits: 1,
  conclusion: 1,
  currency: 2,
  salaryMin: 2,
  salaryMax: 2,
  pipelineId: 3,
};

// Job board distribution is built end to end but hidden until the Google
// service account and the VDAB/Forem partner accesses are in place: flip
// BOARDS_ENABLED to show the checkboxes again.
const BOARDS_ENABLED = false;
const BOARD_CHANNELS = [
  { value: 'google', label: 'Google Jobs', pendingAccess: false },
  { value: 'vdab', label: 'VDAB', pendingAccess: true },
  { value: 'forem', label: 'Le Forem', pendingAccess: true },
];

const JobFormPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const history = useHistory();
  const { url } = useRouteMatch();
  const { jobId } = useParams<{ jobId?: string }>();
  const isEditing = !!jobId;
  const jobsBase = url.replace(/\/(new|[^/]+\/edit)$/, '');
  const backTarget = isEditing ? `${jobsBase}/${jobId}` : jobsBase;

  const { data: job, isLoading: jobLoading, isError: jobError } = useJob(isEditing ? jobId : undefined);
  const create = useCreateJob();
  const update = useUpdateJob();
  const submitting = create.isLoading || update.isLoading;
  const { data: pipelines, isError: pipelinesError } = usePipelines();
  // Same people as the interviewer picker: active admins, HR and planners
  // holding the recruitment right.
  const { data: managers } = useInterviewers();

  const [step, setStep] = useState(0);
  // A new job opens in the language the recruiter reads the app in.
  const uiLanguage = i18n.language.slice(0, 2);
  const [languageCode, setLanguageCode] = useState(
    CONTENT_LANGUAGES.some((l) => l.code === uiLanguage) ? uiLanguage : CONTENT_LANGUAGES[0].code,
  );
  const [content, setContent] = useState<LangContent>(emptyLangContent());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [employmentTypes, setEmploymentTypes] = useState<EmploymentType[]>([]);
  const [workMode, setWorkMode] = useState<WorkMode | undefined>();
  const [salaryMin, setSalaryMin] = useState<number | null>(null);
  const [salaryMax, setSalaryMax] = useState<number | null>(null);
  const [boardChannels, setBoardChannels] = useState<string[]>([]);
  const [currency, setCurrency] = useState<string>('EUR');
  const [pipelineId, setPipelineId] = useState<string | undefined>();
  const [notifyUserIds, setNotifyUserIds] = useState<string[]>([]);

  useEffect(() => {
    if (!job) return;
    setLanguageCode(codeOfLangId(job.languageId));
    setContent({
      title: job.title ?? '',
      description: job.description ?? '',
      requirements: job.requirements ?? '',
      responsibilities: job.responsibilities ?? '',
      benefits: job.benefits ?? '',
      conclusion: job.conclusion ?? '',
    });
    setEmploymentTypes(job.employmentTypes ?? []);
    setBoardChannels(job.boardChannels ?? []);
    setWorkMode(job.workMode ?? undefined);
    setSalaryMin(job.salaryMin);
    setSalaryMax(job.salaryMax);
    setCurrency(job.currency ?? 'EUR');
    setPipelineId(job.pipelineId ?? undefined);
    setNotifyUserIds(job.notifyUserIds ?? []);
  }, [job]);

  useEffect(() => {
    setPipelineId((prev) => prev ?? pipelines?.[0]?.id);
  }, [pipelines]);

  useEffect(() => {
    if (pipelinesError) message.error(t('COMMON.LOAD_ERROR'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pipelinesError]);

  const clearError = (name: string) =>
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

  const errProps = (name: string) => ({
    validateStatus: fieldErrors[name] ? ('error' as const) : undefined,
    help: fieldErrors[name],
  });

  const setField = (key: keyof LangContent, value: string) => {
    setContent((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  const employmentOptions = EMPLOYMENT_TYPES.map((e) => ({ value: e, label: t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`) }));
  const workModeOptions = WORK_MODES.map((w) => ({ value: w, label: t(`WORK_MODE.${w.toUpperCase()}`) }));
  const languageOptions = CONTENT_LANGUAGES.map((l) => ({ value: l.code, label: l.label }));

  const steps = [t('JOBS.STEP_BASICS'), t('JOBS.STEP_CONTENT'), t('JOBS.STEP_COMPENSATION')];

  const buildPayload = (): JobWritePayload => ({
    languageId: langIdOf(languageCode),
    title: content.title,
    description: content.description,
    requirements: content.requirements,
    responsibilities: content.responsibilities || null,
    benefits: content.benefits || null,
    conclusion: content.conclusion || null,
    employmentTypes,
    workMode: workMode as WorkMode,
    currency,
    salaryMin,
    salaryMax,
    pipelineId,
    boardChannels,
    notifyUserIds: notifyUserIds.map(Number),
  });

  const applyServerErrors = (e: unknown) => {
    const err = e as { status?: number; response?: { errors?: Record<string, string[]> } };
    const errors = err?.status === 422 ? err.response?.errors : undefined;
    if (!errors) {
      message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
      return;
    }
    const mapped: Record<string, string> = {};
    Object.entries(errors).forEach(([key, msgs]) => {
      mapped[key] = (msgs && msgs[0]) || '';
    });
    setFieldErrors(mapped);
    const firstStep = Object.keys(mapped)
      .map((key) => FIELD_STEP[key])
      .filter((s) => s !== undefined)
      .sort((a, b) => a - b)[0];
    if (firstStep !== undefined) setStep(firstStep);
    message.error(Object.values(mapped)[0] || t('COMMON.LOAD_ERROR'));
  };

  const handleSave = () => {
    if (!employmentTypes.length) {
      setStep(0);
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    if (!pipelineId) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    setFieldErrors({});
    const payload = buildPayload();
    if (isEditing && job) {
      update.mutate(
        { id: job.id, payload },
        { onSuccess: (saved) => history.push(`${jobsBase}/${saved.id}`), onError: applyServerErrors },
      );
    } else {
      create.mutate(payload, {
        onSuccess: (saved) => history.push(`${jobsBase}/${saved.id}`),
        onError: applyServerErrors,
      });
    }
  };

  if (isEditing && jobLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (isEditing && (jobError || !job)) {
    return (
      <div className={className}>
        <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </div>
    );
  }

  return (
    <div className={className}>
      <Button
        className="back-button"
        type="link"
        icon={<Icon icon={['fas', 'arrow-left']} />}
        onClick={() => history.push(backTarget)}
      >
        {isEditing ? t('JOBS.BACK_TO_JOB') : t('JOBS.BACK_TO_JOBS')}
      </Button>

      <h1 className="page-title">{isEditing ? t('JOBS.EDIT') : t('JOBS.NEW')}</h1>

      <Panel padding="28px 32px">
        <Steps className="form-steps" current={step} size="small" labelPlacement="vertical">
          {steps.map((label) => (
            <Steps.Step key={label} title={label} />
          ))}
        </Steps>

        <Form layout="vertical">
          {step === 0 && (
            <>
              <Form.Item label={t('JOBS.FORM.LANGUAGE')} required {...errProps('languageId')}>
                <Select<string>
                  value={languageCode}
                  onChange={(v) => {
                    setLanguageCode(v);
                    clearError('languageId');
                  }}
                  options={languageOptions}
                />
              </Form.Item>
              <Form.Item label={t('JOBS.FORM.TITLE')} required {...errProps('title')}>
                <Input value={content.title} onChange={(e) => setField('title', e.target.value)} />
              </Form.Item>
              <Form.Item label={t('JOBS.FORM.EMPLOYMENT_TYPES')} required {...errProps('employmentTypes')}>
                <Select<EmploymentType[]>
                  mode="multiple"
                  value={employmentTypes}
                  onChange={(v) => {
                    setEmploymentTypes(v);
                    clearError('employmentTypes');
                  }}
                  options={employmentOptions}
                />
              </Form.Item>
              <Form.Item label={t('JOBS.FORM.WORK_MODE')} {...errProps('workMode')}>
                <Select<WorkMode>
                  value={workMode}
                  onChange={(v) => {
                    setWorkMode(v);
                    clearError('workMode');
                  }}
                  options={workModeOptions}
                />
              </Form.Item>
              <Form.Item label={t('JOBS.FORM.OWNERS')} extra={t('JOBS.FORM.OWNERS_HINT')}>
                <Select<string[]>
                  mode="multiple"
                  value={notifyUserIds}
                  onChange={setNotifyUserIds}
                  placeholder={t('JOBS.FORM.OWNERS_PLACEHOLDER')}
                  optionFilterProp="label"
                  options={(managers ?? []).map((m) => ({ value: m.id, label: m.name }))}
                />
              </Form.Item>
            </>
          )}

          {step === 1 && (
            <JobContentFields
              values={{
                description: content.description,
                requirements: content.requirements,
                responsibilities: content.responsibilities,
                benefits: content.benefits,
                conclusion: content.conclusion,
              }}
              onField={setField}
              errProps={errProps}
            />
          )}

          {step === 2 && (
            <div className="salary-row">
              <Form.Item className="flex-item" label={t('JOBS.FORM.SALARY_MIN')} {...errProps('salaryMin')}>
                <InputNumber
                  className="full-width-number"
                  value={salaryMin ?? undefined}
                  onChange={(v) => {
                    setSalaryMin((v as number | null | undefined) ?? null);
                    clearError('salaryMin');
                  }}
                />
              </Form.Item>
              <Form.Item className="flex-item" label={t('JOBS.FORM.SALARY_MAX')} {...errProps('salaryMax')}>
                <InputNumber
                  className="full-width-number"
                  value={salaryMax ?? undefined}
                  onChange={(v) => {
                    setSalaryMax((v as number | null | undefined) ?? null);
                    clearError('salaryMax');
                  }}
                />
              </Form.Item>
              <Form.Item className="currency-item" label={t('JOBS.FORM.CURRENCY')} {...errProps('currency')}>
                <Input
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    clearError('currency');
                  }}
                />
              </Form.Item>
            </div>
          )}

        </Form>

        <div className="footer-bar">
          <div>
            {step > 0 && <Button onClick={() => setStep((s) => Math.max(0, s - 1))}>{t('COMMON.BACK')}</Button>}
          </div>
          <Space>
            <Button onClick={() => history.push(jobsBase)}>{t('COMMON.CANCEL')}</Button>
            {step < STEP_COUNT - 1 ? (
              <Button type="primary" onClick={() => setStep((s) => Math.min(STEP_COUNT - 1, s + 1))}>
                {t('COMMON.NEXT')}
              </Button>
            ) : (
              <Button type="primary" loading={submitting} onClick={handleSave}>
                {t('COMMON.SAVE')}
              </Button>
            )}
          </Space>
        </div>
      </Panel>
    </div>
  );
};

const JobFormPageStyled = styled(JobFormPage)`
  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .error-alert {
    margin-top: 16px;
  }

  .back-button {
    padding-left: 0;
    margin-bottom: 8px;
  }

  .page-title {
    font-size: 24px;
    font-weight: 800;
    margin: 0 0 22px;
  }

  .board-options {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .board-soon {
    color: ${colors.grey};
    font-size: 12px;
  }

  .form-steps {
    margin-bottom: 24px;
  }

  /* Three fixed columns, per the Recrutement design: amounts are a handful of
     digits and should not stretch across the step. */
  .salary-row {
    display: grid;
    grid-template-columns: 264px 264px 264px;
    gap: 14px;
  }

  @media (max-width: 900px) {
    .salary-row {
      grid-template-columns: 1fr;
    }
  }

  .flex-item,
  .currency-item {
    margin-bottom: 0;
  }

  .full-width-number {
    width: 100%;
  }

  .footer-bar {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid ${colors.greyLight};
  }
`;

export default JobFormPageStyled;
