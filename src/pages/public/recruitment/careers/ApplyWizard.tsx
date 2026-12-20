import Icon from '@/components/icon/Icon';
import { EmploymentType, FormField } from '@/pages/app/team/recruitment/types';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { useCountries } from '@/hooks/use-countries';
import AddressAutocomplete from './AddressAutocomplete';
import AvailabilityGrid from './AvailabilityGrid';
import DynamicField, { ConsentItem } from '../DynamicField';
import { ApplyData } from '../types';
import { buildApplyData, CV_MAX_BYTES, CV_EXTENSIONS } from '../utils/applyData';
import VideoRecorder from './VideoRecorder';
import { formatDateMaskInput } from '../utils/dateMask';
import { resetViewportZoom } from '../utils/viewportZoom';
import { Button, Checkbox, Form, Input, Radio, Select, Switch, Upload, message } from 'antd';
import ApplySuccess from './ApplySuccess';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  formFields: FormField[];
  employmentTypes: EmploymentType[];
  onSubmit: (data: ApplyData, callbacks: MutationCallbacks) => void;
  submitting: boolean;
  recruiter?: { name: string; initials: string } | null;
  onSeeOtherJobs?: () => void;
  className?: string;
};

const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

// iOS Safari hands out camera/library Files backed by a temp file it may
// release before the submit — the later upload then dies with a bare network
// error. Copy the bytes into memory the moment the file is picked.
const snapshotFile = async (file: File): Promise<File> => {
  try {
    return new File([await file.arrayBuffer()], file.name, { type: file.type });
  } catch {
    return file;
  }
};

// Re-encode the photo as a bounded JPEG: keeps a 12MP selfie under the 5MB
// server cap and pins the bytes in memory (same iOS trap as above). Falls
// back to a plain snapshot when the image cannot be decoded.
const compressPhoto = (file: File): Promise<File> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1280;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        snapshotFile(file).then(resolve);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
          else snapshotFile(file).then(resolve);
        },
        'image/jpeg',
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      snapshotFile(file).then(resolve);
    };
    img.src = url;
  });

const ApplyWizard: React.FC<Props> = ({
  formFields,
  employmentTypes,
  onSubmit,
  submitting,
  recruiter,
  onSeeOtherJobs,
  className,
}) => {
  const { t, i18n } = useTranslation('recruitment');
  const [form] = Form.useForm();
  const { countries } = useCountries();
  const [step, setStep] = useState(0);
  const [cv, setCv] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [showSecondary, setShowSecondary] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applicantName, setApplicantName] = useState('');

  const visibleFields = formFields.filter((f) => f.isVisible && f.type !== 'file');

  const countryOptions = countries.map((c) => ({ value: c.code, label: `${c.emoji ? `${c.emoji} ` : ''}${c.label}` }));
  const spokenLangOptions = CONTENT_LANGUAGES.filter((l) => ['en', 'fr', 'nl'].includes(l.code)).map((l) => ({
    value: l.id,
    label: t(`LANGUAGES.${l.code.toUpperCase()}`),
  }));
  const employmentTypeOptions = employmentTypes.map((e) => ({
    value: e,
    label: t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`),
  }));
  const singleEmployment = employmentTypes.length === 1 ? employmentTypes[0] : undefined;
  const selectedEmployment = Form.useWatch('employmentType', form);
  const selectedSpoken: string[] = Form.useWatch('spokenLanguages', form) ?? [];

  // Prefill the spoken languages with the page language: someone applying in
  // French presumably speaks it. Stops as soon as the candidate touches the
  // field, so a manual selection is never overwritten by the switcher.
  const pageLangId = CONTENT_LANGUAGES.find((l) => l.code === i18n.language.slice(0, 2))?.id;
  useEffect(() => {
    const inOptions = CONTENT_LANGUAGES.some((l) => l.id === pageLangId && ['en', 'fr', 'nl'].includes(l.code));
    if (!pageLangId || !inOptions) return;
    if (form.isFieldTouched('spokenLanguages')) return;
    form.setFieldsValue({ spokenLanguages: [pageLangId] });
  }, [pageLangId, form]);

  const recapFirstName = Form.useWatch('firstName', form) as string | undefined;
  const recapLastName = Form.useWatch('lastName', form) as string | undefined;
  const recapEmail = Form.useWatch('email', form) as string | undefined;
  const recapPhone = Form.useWatch('phone', form) as string | undefined;
  const recapAvailability = (Form.useWatch('availability', form) as string[] | undefined) ?? [];

  const steps: { key: string; title: string; hint: string; fields: string[] }[] = [
    {
      key: 'profile',
      title: t('PUBLIC.STEP_YOU'),
      hint: t('PUBLIC.STEP_YOU_HINT'),
      fields: [
        'firstName',
        'lastName',
        'email',
        'phone',
        'birthdate',
        'employmentType',
        'spokenLanguages',
        'address',
        'city',
        'zip',
        'country',
      ],
    },
    {
      key: 'availability',
      title: t('PUBLIC.STEP_AVAILABILITY'),
      hint: t('PUBLIC.AVAILABILITY_GRID_HINT'),
      fields: ['availability', 'interviewAvailability', ...visibleFields.map((f) => f.id)],
    },
    {
      key: 'documents',
      title: t('PUBLIC.STEP_DOCUMENTS'),
      hint: t('PUBLIC.STEP_DOCUMENTS_HINT'),
      fields: ['message'],
    },
    {
      key: 'review',
      title: t('PUBLIC.STEP_REVIEW'),
      hint: t('PUBLIC.REVIEW_HINT'),
      fields: ['consentTalentPool'],
    },
  ];
  const current = steps[step];
  const isLast = step === steps.length - 1;
  const stepShown = (key: string) => current.key === key;

  const next = async () => {
    try {
      await form.validateFields(current.fields);
      setStep((s) => s + 1);
      resetViewportZoom();
      window.scrollTo({ top: 0 });
    } catch {}
  };

  const beforePhoto = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!PHOTO_EXTENSIONS.includes(ext)) {
      message.error(t('PUBLIC.UPLOAD_INVALID_TYPE'));
      return Upload.LIST_IGNORE;
    }
    if (file.size > PHOTO_MAX_BYTES * 4) {
      message.error(t('PUBLIC.UPLOAD_TOO_LARGE'));
      return Upload.LIST_IGNORE;
    }
    compressPhoto(file).then((ready) => {
      if (ready.size > PHOTO_MAX_BYTES) {
        message.error(t('PUBLIC.UPLOAD_TOO_LARGE'));
        return;
      }
      setPhoto(ready);
    });
    return false;
  };

  const submit = async () => {
    let values: Record<string, unknown>;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    // The candidate language is the page language: the topbar switcher already
    // is the explicit choice, no need for a dedicated form field.
    values.languageId = CONTENT_LANGUAGES.find((l) => l.code === i18n.language.slice(0, 2))?.id;
    const data = buildApplyData(values, { cv, photo, video, showSecondary, visibleFields });
    onSubmit(data, {
      onSuccess: () => {
        setApplicantName(data.firstName);
        setApplied(true);
        resetViewportZoom();
        window.scrollTo({ top: 0 });
      },
      onError: (e) => {
        const err = e as { status?: number; response?: { errors?: Record<string, string[]> } };
        const errors = err?.status === 422 ? err.response?.errors : undefined;
        if (errors) {
          form.setFields(Object.entries(errors).map(([name, msgs]) => ({ name, errors: [msgs?.[0] ?? ''] })));
          const firstKey = Object.keys(errors)[0];
          const idx = steps.findIndex((s) => s.fields.includes(firstKey));
          if (idx >= 0) setStep(idx);
          message.error(Object.values(errors)[0]?.[0] ?? t('PUBLIC.SUBMIT_ERROR'));
        } else {
          message.error(apiErrorMessage(e, t('PUBLIC.SUBMIT_ERROR')));
        }
      },
    });
  };

  if (applied)
    return (
      <div className={`${className} wizard-wrap`}>
        <ApplySuccess applicantName={applicantName} recruiter={recruiter} onSeeOtherJobs={onSeeOtherJobs} />
      </div>
    );

  return (
    <div className={`${className} wizard-wrap`}>
      <div className="steps-bar">
        {steps.map((s, i) => (
          <div className={`step-cell${i === steps.length - 1 ? ' final' : ''}`} key={s.key}>
            <span
              className={`step-number${i === step ? ' active' : ''}${i < step ? ' done' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (i >= step) return;
                setStep(i);
                resetViewportZoom();
              }}
              onKeyDown={(e) => {
                if (i < step && (e.key === 'Enter' || e.key === ' ')) setStep(i);
              }}
            >
              {i + 1}
            </span>
            {i < steps.length - 1 && <span className={`step-connector${i < step ? ' done' : ''}`} />}
          </div>
        ))}
      </div>

      <div className="pane-body">
        <h2 className="step-title">{current.title}</h2>
        <p className="step-hint">{current.hint}</p>

        <Form className="wizard-form" form={form} layout="vertical" requiredMark>
          <div className={`step-pane${stepShown('profile') ? ' visible' : ''}`}>
            <div className="field-grid">
              <Form.Item name="firstName" label={t('PUBLIC.FIRST_NAME')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="lastName" label={t('PUBLIC.LAST_NAME')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </div>
            <Form.Item name="email" label={t('PUBLIC.EMAIL')} rules={[{ required: true, type: 'email' }]}>
              <Input type="email" placeholder="you@example.com" />
            </Form.Item>
            <div className="field-grid">
              <Form.Item name="phone" label={t('PUBLIC.PHONE')}>
                <Input type="tel" placeholder="+32" />
              </Form.Item>
              <Form.Item
                name="birthdate"
                label={t('PUBLIC.BIRTHDATE')}
                required
                normalize={formatDateMaskInput}
                rules={[
                  {
                    validator: (_, v: string | undefined) => {
                      if (!v) return Promise.reject(new Error(t('COMMON.REQUIRED_FIELDS')));
                      const parsed = moment(v, 'DD/MM/YYYY', true);
                      if (v.length < 10 || !parsed.isValid()) {
                        return Promise.reject(new Error(t('PUBLIC.BIRTHDATE_INVALID')));
                      }
                      const age = moment().diff(parsed, 'years');
                      return age >= 15 && age <= 80
                        ? Promise.resolve()
                        : Promise.reject(new Error(t('PUBLIC.BIRTHDATE_RANGE')));
                    },
                  },
                ]}
              >
                <Input inputMode="numeric" maxLength={10} placeholder={t('PUBLIC.BIRTHDATE_PLACEHOLDER')} />
              </Form.Item>
            </div>

            {singleEmployment ? (
              <Form.Item name="employmentType" initialValue={singleEmployment} hidden>
                <input type="hidden" />
              </Form.Item>
            ) : (
              <Form.Item name="employmentType" label={t('PUBLIC.EMPLOYMENT_TYPE')} rules={[{ required: true }]}>
                <Radio.Group className="pill-group">
                  {employmentTypeOptions.map((o) => (
                    <Radio
                      key={o.value}
                      value={o.value}
                      className={`pill${o.value === selectedEmployment ? ' selected' : ''}`}
                    >
                      {o.label}
                    </Radio>
                  ))}
                </Radio.Group>
              </Form.Item>
            )}

            <div className="pane-divider" />

            {/* Optional: handing over a home address before anyone has even
                read your application reads as too much, and nothing in the
                hiring flow needs it at this point. */}
            <Form.Item name="address" label={t('PUBLIC.ADDRESS')}>
              <AddressAutocomplete
                placeholder={t('PUBLIC.ADDRESS_SEARCH')}
                onSelectAddress={(s) =>
                  form.setFieldsValue({
                    address: s.address,
                    ...(s.city ? { city: s.city } : {}),
                    ...(s.zip ? { zip: s.zip } : {}),
                    ...(s.country && countryOptions.some((c) => c.value === s.country) ? { country: s.country } : {}),
                  })
                }
              />
            </Form.Item>
            <div className="field-grid">
              <Form.Item name="zip" label={t('PUBLIC.ZIP')}>
                <Input />
              </Form.Item>
              <Form.Item name="city" label={t('PUBLIC.CITY')}>
                <Input />
              </Form.Item>
            </div>
            <Form.Item name="country" label={t('PUBLIC.COUNTRY')}>
              <Select
                showSearch
                optionFilterProp="label"
                options={countryOptions}
                placeholder={t('PUBLIC.COUNTRY_PLACEHOLDER')}
              />
            </Form.Item>

            <Form.Item>
              <Switch className="inline-switch" checked={showSecondary} onChange={setShowSecondary} size="small" />
              {t('PUBLIC.ADD_SECOND_ADDRESS')}
            </Form.Item>
            {showSecondary && (
              <>
                <Form.Item name="secondaryAddress" label={t('PUBLIC.ADDRESS')}>
                  <Input />
                </Form.Item>
                <div className="field-grid">
                  <Form.Item name="secondaryZip" label={t('PUBLIC.ZIP')}>
                    <Input />
                  </Form.Item>
                  <Form.Item name="secondaryCity" label={t('PUBLIC.CITY')}>
                    <Input />
                  </Form.Item>
                </div>
                <Form.Item name="secondaryCountry" label={t('PUBLIC.COUNTRY')}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={countryOptions}
                    placeholder={t('PUBLIC.COUNTRY_PLACEHOLDER')}
                    allowClear
                  />
                </Form.Item>
              </>
            )}

            <div className="pane-divider" />

            <Form.Item name="spokenLanguages" label={t('PUBLIC.SPOKEN_LANGUAGES')}>
              <Checkbox.Group className="pill-group">
                {spokenLangOptions.map((o) => (
                  <Checkbox
                    key={o.value}
                    value={o.value}
                    className={`pill${selectedSpoken.includes(o.value) ? ' selected' : ''}`}
                  >
                    {o.label}
                  </Checkbox>
                ))}
              </Checkbox.Group>
            </Form.Item>
          </div>

          <div className={`step-pane${stepShown('availability') ? ' visible' : ''}`}>
            <Form.Item name="availability">
              <AvailabilityGrid />
            </Form.Item>
            <Form.Item name="interviewAvailability" label={t('PUBLIC.AVAILABILITY_NOTES')}>
              <Input.TextArea rows={2} maxLength={1000} placeholder={t('PUBLIC.AVAILABILITY_PLACEHOLDER')} />
            </Form.Item>
            {visibleFields.length > 0 && <div className="pane-divider" />}
            {visibleFields.map((field) => (
              <DynamicField key={field.id} field={field} />
            ))}
          </div>

          <div className={`step-pane${stepShown('documents') ? ' visible' : ''}`}>
            <Form.Item label={t('PUBLIC.CV')}>
              <Upload.Dragger
                beforeUpload={(file) => {
                  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
                  if (!CV_EXTENSIONS.includes(ext)) {
                    message.error(t('PUBLIC.UPLOAD_INVALID_TYPE'));
                    return Upload.LIST_IGNORE;
                  }
                  if (file.size > CV_MAX_BYTES) {
                    message.error(t('PUBLIC.UPLOAD_TOO_LARGE'));
                    return Upload.LIST_IGNORE;
                  }
                  snapshotFile(file).then(setCv);
                  return false;
                }}
                maxCount={1}
                onRemove={() => setCv(null)}
                accept=".pdf,.doc,.docx"
              >
                <p className="drag-icon ant-upload-drag-icon">
                  <Icon icon={['fas', 'file-lines']} className="drag-inbox-icon" />
                </p>
                <p className="drag-text ant-upload-text">{t('PUBLIC.CV_DROP')}</p>
                <p className="drag-hint ant-upload-hint">{t('PUBLIC.CV_HINT')}</p>
              </Upload.Dragger>
            </Form.Item>

            <Form.Item label={t('PUBLIC.PHOTO')}>
              <div className="photo-row">
                <span className="photo-preview">
                  {photo ? (
                    <img src={URL.createObjectURL(photo)} alt={t('PUBLIC.PHOTO')} />
                  ) : (
                    <Icon icon={['far', 'user']} className="photo-placeholder" />
                  )}
                </span>
                <div className="photo-meta">
                  <div className="photo-title">{t('PUBLIC.PHOTO_TAKE_SELFIE')}</div>
                  <div className="photo-hint">{t('PUBLIC.PHOTO_HINT')}</div>
                </div>
                <Upload
                  accept="image/jpeg,image/png,image/webp"
                  capture="user"
                  showUploadList={false}
                  beforeUpload={(file) => beforePhoto(file)}
                >
                  <Button className="camera-button" type="primary" icon={<Icon icon={['fas', 'camera']} />}>
                    {t('PUBLIC.PHOTO_CAMERA')}
                  </Button>
                </Upload>
                <Upload
                  accept="image/jpeg,image/png,image/webp"
                  showUploadList={false}
                  beforeUpload={(file) => beforePhoto(file)}
                >
                  <span className="photo-import">{t('PUBLIC.PHOTO_UPLOAD')}</span>
                </Upload>
                {photo && (
                  <Button type="text" onClick={() => setPhoto(null)}>
                    {t('COMMON.DELETE')}
                  </Button>
                )}
              </div>
            </Form.Item>

            <Form.Item label={t('PUBLIC.VIDEO.LABEL')}>
              <div className="video-block">
                <div className="video-block-hint">{t('PUBLIC.VIDEO.BLOCK_HINT', { seconds: 30 })}</div>
                <VideoRecorder video={video} onChange={setVideo} />
              </div>
            </Form.Item>

            <Form.Item name="message" label={t('PUBLIC.MESSAGE')}>
              <Input.TextArea rows={4} maxLength={5000} placeholder={t('PUBLIC.MESSAGE_PLACEHOLDER')} />
            </Form.Item>
          </div>

          <div className={`step-pane${stepShown('review') ? ' visible' : ''}`}>
            <div className="recap">
              <div className="recap-row">
                <span className="recap-label">{t('PUBLIC.REVIEW_NAME')}</span>
                <span className="recap-value">{[recapFirstName, recapLastName].filter(Boolean).join(' ') || '-'}</span>
              </div>
              <div className="recap-row">
                <span className="recap-label">{t('PUBLIC.REVIEW_CONTACT')}</span>
                <span className="recap-value">{[recapEmail, recapPhone].filter(Boolean).join(' · ') || '-'}</span>
              </div>
              <div className="recap-row">
                <span className="recap-label">{t('PUBLIC.REVIEW_AVAILABILITY')}</span>
                <span className="recap-value">
                  {recapAvailability.length
                    ? t(recapAvailability.length === 1 ? 'PUBLIC.REVIEW_SLOTS' : 'PUBLIC.REVIEW_SLOTS_plural', {
                        count: recapAvailability.length,
                      })
                    : '-'}
                </span>
              </div>
              <div className="recap-row last">
                <span className="recap-label">{t('PUBLIC.REVIEW_DOCUMENTS')}</span>
                <span className="recap-value">
                  {[cv ? t('PUBLIC.CV') : null, photo ? t('PUBLIC.PHOTO') : null, video ? t('PUBLIC.VIDEO.LABEL') : null]
                    .filter(Boolean)
                    .join(' · ') || '-'}
                </span>
              </div>
            </div>

            <ConsentItem name="consentTalentPool" valuePropName="checked" initialValue>
              <Checkbox className="consent-box">{t('PUBLIC.CONSENT_TALENT_POOL')}</Checkbox>
            </ConsentItem>
          </div>
        </Form>
      </div>

      <div className="nav-bar">
        {step > 0 && (
          <Button className="back-button" onClick={() => setStep((s) => Math.max(0, s - 1))}>
            {t('COMMON.BACK')}
          </Button>
        )}
        <span className="nav-step-hint">{t('PUBLIC.STEP_OF', { current: step + 1, total: steps.length })}</span>
        {isLast ? (
          <Button className="next-button" type="primary" loading={submitting} onClick={submit}>
            {t('PUBLIC.SUBMIT')}
          </Button>
        ) : (
          <Button className="next-button" type="primary" onClick={next}>
            {t('PUBLIC.CONTINUE')}
          </Button>
        )}
      </div>
    </div>
  );
};

const ApplyWizardStyled = styled(ApplyWizard)`
  &.wizard-wrap {
    background: #fff;
    border-radius: 20px;
    overflow: hidden;
    font-size: 14px;
  }

  .steps-bar {
    display: flex;
    align-items: center;
    padding: 20px clamp(18px, 4vw, 26px) 16px;
    border-bottom: 1px solid #e2e7ee;
  }

  .step-cell {
    display: flex;
    align-items: center;
    flex: 1 1 0%;
    min-width: 0;

    &.final {
      flex: 0 0 auto;
    }
  }

  .step-number {
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    border: 1.5px solid #e2e7ee;
    background: #fff;
    color: #98a2b3;

    &.active {
      border-color: var(--brand, #005961);
      color: var(--brand, #005961);
    }

    &.done {
      border-color: var(--brand, #005961);
      background: var(--brand, #005961);
      color: #fff;
      cursor: pointer;
    }
  }

  .step-connector {
    flex: 1 1 auto;
    height: 1.5px;
    background: #e2e7ee;
    margin: 0 4px;

    &.done {
      background: var(--brand, #005961);
    }
  }

  .pane-body {
    padding: clamp(18px, 4vw, 26px);
  }

  .step-pane {
    display: none;

    &.visible {
      display: block;
    }
  }

  .step-title {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.01em;
    margin: 0;
    color: var(--ink, #1f2c3d);
  }

  .step-hint {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin: 6px 0 22px;
  }

  .wizard-form {
    .ant-form-item {
      display: block;
      margin-bottom: 16px;
    }

    /* The label always sits ABOVE its field, whatever global form styles the
       app ships: side labels broke the alignment on mobile. */
    .ant-form-item-label {
      display: block;
      width: 100%;
      max-width: 100%;
      text-align: left;
      padding-bottom: 6px;
    }

    .ant-form-item-control {
      display: block;
      width: 100%;
      max-width: 100%;
      flex: none;
    }

    .ant-form-item-label > label {
      font-size: 13px;
      font-weight: 600;
      color: var(--ink, #1f2c3d);
    }

    .ant-input,
    .ant-picker,
    .ant-select-selector,
    .ant-input-number {
      border-radius: 12px !important;
      border-color: #e2e7ee !important;
      background: #f9fafb !important;
      /* 16px keeps iOS Safari from auto-zooming on focus. */
      font-size: 16px;
    }

    .ant-input:not(textarea),
    .ant-picker,
    .ant-select:not(.ant-select-customize-input) .ant-select-selector {
      height: 44px;
    }

    .ant-input:not(textarea) {
      padding: 0 14px;
      line-height: 44px;
    }

    textarea.ant-input {
      padding: 12px 14px;
    }

    .ant-select-selection-item,
    .ant-select-selection-placeholder,
    .ant-select-selection-search-input {
      line-height: 42px !important;
      height: 42px !important;
    }

    .ant-picker {
      padding: 0 14px;
      width: 100%;
    }

    .ant-input::placeholder {
      color: #98a2b3;
      font-weight: 400;
    }

    /* Fixed green, never the brand color: a red-branded company made the
       dropzone look like a validation error. */
    .ant-upload.ant-upload-drag {
      background: #eefbf4;
      border: 1.5px dashed #4cbf8d;
      border-radius: 14px;
    }
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0 12px;

    @media (max-width: 560px) {
      grid-template-columns: 1fr;
    }
  }

  .pane-divider {
    height: 1px;
    background: #e2e7ee;
    margin: 4px 0 18px;
  }

  .full-width {
    width: 100%;
  }

  .pill-group {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    font-size: 13px;
    font-weight: 500;
    padding: 9px 14px;
    margin: 0;
    border-radius: 999px;
    background: #f6f8fa;
    border: 1px solid #e2e7ee;
    color: #51657a;
    cursor: pointer;

    .ant-radio,
    .ant-checkbox {
      display: none;
    }

    span.ant-radio + *,
    .ant-checkbox + span {
      padding: 0;
    }

    &.selected {
      background: var(--brand, #005961);
      border-color: var(--brand, #005961);
      color: #fff;
    }
  }

  .inline-switch {
    margin-right: 8px;
  }

  .drag-icon {
    margin: 0;
  }

  .drag-inbox-icon {
    color: #4cbf8d;
    font-size: 22px;
  }

  .drag-text {
    font-weight: 600;
    font-size: 15px;
    margin-top: 10px;
  }

  .drag-hint {
    color: #51657a;
    font-weight: 400;
    font-size: 13px;
  }

  .video-block-hint {
    font-size: 13px;
    color: #51657a;
    margin-bottom: 10px;
  }

  .video-selected {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .video-check {
    color: var(--brand, #005961);
    font-size: 16px;
  }

  .video-selected-name {
    font-size: 14px;
    font-weight: 600;
  }

  .photo-row {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    border: 1px solid #e2e7ee;
    border-radius: 14px;
    padding: 14px 16px;
    background: #f9fafb;
  }

  .photo-preview {
    width: 52px;
    height: 52px;
    flex: none;
    border-radius: 50%;
    background: #edf1f5;
    color: #98a2b3;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .photo-placeholder {
    font-size: 22px;
  }

  .photo-meta {
    flex: 1;
    min-width: 150px;
  }

  .photo-title {
    font-weight: 600;
    font-size: 14px;
  }

  .photo-hint {
    color: #51657a;
    font-weight: 400;
    font-size: 12px;
    margin-top: 3px;
  }

  .camera-button {
    border-radius: 11px;
    background: var(--brand, #005961);
    border-color: var(--brand, #005961);
    font-weight: 600;

    .anticon,
    svg {
      margin-right: 6px;
    }
  }

  .photo-import {
    font-size: 13px;
    font-weight: 600;
    color: #51657a;
    cursor: pointer;

    &:hover {
      color: var(--brand, #005961);
    }
  }

  .recap {
    border: 1px solid #e2e7ee;
    border-radius: 14px;
    overflow: hidden;
    margin-bottom: 18px;
  }

  .recap-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding: 14px 16px;
    border-bottom: 1px solid #e2e7ee;

    &.last {
      border-bottom: none;
    }
  }

  .recap-label {
    flex: 1;
    color: #51657a;
    font-weight: 400;
    font-size: 13px;
  }

  .recap-value {
    font-weight: 600;
    font-size: 14px;
  }

  .consent-box {
    display: flex;
    align-items: flex-start;
    gap: 4px;
    background: #f6f8fa;
    border-radius: 12px;
    padding: 14px;
    width: 100%;
    margin: 0 0 10px;

    .ant-checkbox-checked .ant-checkbox-inner {
      background: var(--brand, #005961);
      border-color: var(--brand, #005961);
    }
  }

  .nav-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 16px clamp(18px, 4vw, 26px);
    border-top: 1px solid #e2e7ee;
    background: #f9fafb;
  }

  .back-button {
    height: 46px;
    padding: 0 22px;
    border-radius: 12px;
    border-color: #e2e7ee;
    font-weight: 600;
    color: #51657a;
  }

  .nav-step-hint {
    flex: 1;
    font-size: 13px;
    font-weight: 400;
    color: #51657a;
  }

  .next-button {
    height: 46px;
    padding: 0 26px;
    border-radius: 12px;
    background: var(--brand, #005961);
    border-color: var(--brand, #005961);
    font-weight: 600;
  }
`;

export default ApplyWizardStyled;
