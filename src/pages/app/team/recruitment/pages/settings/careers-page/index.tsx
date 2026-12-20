import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { CareersMode, CareersSettingsPayload } from '@/pages/app/team/recruitment/api/careersSettings';
import { Panel } from '@/pages/app/team/recruitment/components';
import {
  useCareersPhotos,
  useCareersSettings,
  useGenerateCareersContent,
  useSetHeroFromUrl,
  useSlugAvailability,
  useTranslateCareersPage,
  useUpdateCareersSettings,
  useUpdateCareersTranslation,
} from '@/pages/app/team/recruitment/hooks/useCareersSettings';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { Alert, Button, Form, Input, InputNumber, Modal, Radio, Spin, Switch, Upload, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';

// Client-side mirror of the server's slug normalization: lowercase ascii,
// spaces to hyphens, nothing else. A trailing hyphen is tolerated while
// typing and trimmed at save time.
const slugify = (value: string | undefined): string =>
  (value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9-\s]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '');

// Fallback only: the API tells us where the page really lives, which differs
// between staging and production. Hardcoding it sent staging testers to the
// production site.
const PUBLIC_COMPANIES_BASE = 'https://shyfter.com/companies/';

// The texts a visitor reads, and which therefore exist in every language.
// The year, the colours and the urls are the same in Dutch as in French.
const TRANSLATABLE_FIELDS = [
  { key: 'tagline', label: 'SETTINGS.CAREERS_PAGE.TAGLINE' },
  { key: 'sector', label: 'SETTINGS.CAREERS_PAGE.SECTOR' },
  { key: 'hqAddress', label: 'SETTINGS.CAREERS_PAGE.HQ_ADDRESS' },
  { key: 'companyAbout', label: 'SETTINGS.CAREERS_PAGE.ABOUT' },
] as const;

const COLOR_FIELDS = ['primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor', 'textColor'] as const;

const COLOR_DEFAULTS: Record<typeof COLOR_FIELDS[number], string> = {
  primaryColor: '#005961',
  secondaryColor: '#1F2C3D',
  accentColor: '#22EF84',
  backgroundColor: '#FFFFFF',
  textColor: '#1F2C3D',
};

const CareersPageSettings: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const { activeDepartmentId } = useAppState();
  const [form] = Form.useForm();
  const { data: settings, isLoading, isError } = useCareersSettings();
  const updateSettings = useUpdateCareersSettings();
  const translatePage = useTranslateCareersPage();
  const updateTranslation = useUpdateCareersTranslation();

  // Which language the four texts are being edited in. Null until the settings
  // land, since the source language comes with them.
  const [editLanguage, setEditLanguage] = useState<string | null>(null);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [heroFile, setHeroFile] = useState<File | null>(null);

  const generateContent = useGenerateCareersContent();
  const setHero = useSetHeroFromUrl();
  const [photosOpen, setPhotosOpen] = useState(false);
  const [photoQuery, setPhotoQuery] = useState('');
  const debouncedPhotoQuery = useDebouncedValue(photoQuery, 400);
  const photos = useCareersPhotos(debouncedPhotoQuery, photosOpen);

  const mode: CareersMode = Form.useWatch('careersMode', form) ?? 'jobs';

  const slugValue = ((Form.useWatch('careersSubdomain', form) as string | undefined) ?? '').replace(/-+$/, '');
  const debouncedSlug = useDebouncedValue(slugValue, 400);
  const slugCheck = useSlugAvailability(debouncedSlug, settings?.careersSubdomain ?? null);
  const slugTaken = slugCheck.data ? !slugCheck.data.available : false;

  const generateWithAi = () => {
    const values = form.getFieldsValue(['sector', 'foundedYear', 'tagline', 'companyAbout']);
    generateContent.mutate(
      {
        sector: (values.sector as string) || undefined,
        foundedYear: (values.foundedYear as number | null) ?? undefined,
        tagline: (values.tagline as string) || undefined,
        about: (values.companyAbout as string) || undefined,
      },
      {
        onSuccess: (generated) => {
          form.setFieldsValue({ tagline: generated.tagline, companyAbout: generated.about });
          message.success(t('SETTINGS.CAREERS_PAGE.AI_GENERATED'));
        },
        onError: (e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.AI_ERROR'))),
      },
    );
  };

  const openPhotoSuggestions = () => {
    const initialQuery = (
      (form.getFieldValue('sector') as string) ||
      settings?.sector ||
      settings?.companyName ||
      'team work'
    ).trim();
    setPhotoQuery(initialQuery);
    setPhotosOpen(true);
  };

  const pickPhoto = (url: string | null) => {
    if (!url) return;
    setHero.mutate(url, {
      onSuccess: () => {
        setHeroFile(null);
        setPhotosOpen(false);
        message.success(t('SETTINGS.CAREERS_PAGE.PHOTO_PICKED'));
      },
      onError: (e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.SAVE_ERROR'))),
    });
  };

  const photosError = photos.isError
    ? (photos.error as { status?: number })?.status === 503
      ? t('SETTINGS.CAREERS_PAGE.PEXELS_NOT_CONFIGURED')
      : t('COMMON.LOAD_ERROR')
    : null;

  useEffect(() => {
    if (!settings) return;
    form.setFieldsValue({
      careersMode: settings.careersMode,
      careersSubdomain: settings.careersSubdomain ?? '',
      tagline: settings.tagline ?? '',
      sector: settings.sector ?? '',
      foundedYear: settings.foundedYear,
      hqAddress: settings.hqAddress ?? '',
      companyAbout: settings.companyAbout ?? '',
      websiteUrl: settings.websiteUrl ?? '',
      linkedinUrl: settings.linkedinUrl ?? '',
      legalUrl: settings.legalUrl ?? '',
      privacyUrl: settings.privacyUrl ?? '',
      replyToEmail: settings.replyToEmail ?? '',
      primaryColor: settings.primaryColor ?? COLOR_DEFAULTS.primaryColor,
      secondaryColor: settings.secondaryColor ?? COLOR_DEFAULTS.secondaryColor,
      accentColor: settings.accentColor ?? COLOR_DEFAULTS.accentColor,
      backgroundColor: settings.backgroundColor ?? COLOR_DEFAULTS.backgroundColor,
      textColor: settings.textColor ?? COLOR_DEFAULTS.textColor,
      showSalary: settings.showSalary,
    });
  }, [settings, form]);

  // Switching language swaps only the four texts: everything else on this
  // screen is shared by every language and stays where it is.
  useEffect(() => {
    if (!settings) return;
    const texts = isSourceLanguage
      ? {
          tagline: settings.tagline ?? '',
          sector: settings.sector ?? '',
          hqAddress: settings.hqAddress ?? '',
          companyAbout: settings.companyAbout ?? '',
        }
      : {
          tagline: editedTranslation?.tagline ?? '',
          sector: editedTranslation?.sector ?? '',
          hqAddress: editedTranslation?.hqAddress ?? '',
          companyAbout: editedTranslation?.companyAbout ?? '',
        };
    form.setFieldsValue(texts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editLanguage, settings]);

  const logoPreview = logoFile ? URL.createObjectURL(logoFile) : settings?.logoUrl ?? null;
  const heroPreview = heroFile ? URL.createObjectURL(heroFile) : settings?.heroUrl ?? null;

  // The default company slug resolves publicly without being saved, so the
  // branded URL always exists: typed slug > saved slug > default suggestion.
  const effectiveSlug =
    slugify(slugValue) ||
    settings?.careersSubdomain ||
    slugify(settings?.companyName ?? '') ||
    activeDepartmentId ||
    '';
  // The API answers with the base of the current environment; the slug may
  // still be unsaved, so only its host is reused.
  const publicBase = settings?.publicUrl
    ? `${settings.publicUrl.replace(/\/companies\/.*$/, '')}/companies/`
    : PUBLIC_COMPANIES_BASE;
  const publicUrl = `${publicBase}${encodeURIComponent(effectiveSlug)}`;

  // The four texts exist once per language. The account's own language holds
  // the source, on the settings row; the others hold a translation the client
  // can correct by hand, which is the point: a machine draft nobody can fix
  // would be worse than none.
  const sourceLanguage = settings?.languageCode ?? CONTENT_LANGUAGES[0].code;
  const editedLanguage = editLanguage ?? sourceLanguage;
  const isSourceLanguage = editedLanguage === sourceLanguage;
  const editedLanguageId = CONTENT_LANGUAGES.find((language) => language.code === editedLanguage)?.id;
  const editedTranslation = settings?.translations?.find((tr) => tr.languageId === editedLanguageId) ?? null;

  const save = async () => {
    let values: Record<string, unknown>;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    // Editing a translation writes that language only: the colours, the
    // images and the links belong to the page, not to a language.
    if (!isSourceLanguage && editedLanguageId) {
      updateTranslation.mutate(
        {
          languageId: editedLanguageId,
          payload: {
            tagline: (values.tagline as string) ?? '',
            sector: (values.sector as string) ?? '',
            hqAddress: (values.hqAddress as string) ?? '',
            companyAbout: (values.companyAbout as string) ?? '',
          },
        },
        {
          onSuccess: () => message.success(t('SETTINGS.CAREERS_PAGE.SAVED')),
          onError: (e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.SAVE_ERROR'))),
        },
      );

      return;
    }

    const payload: CareersSettingsPayload = {
      careersMode: values.careersMode as CareersMode,
      careersSubdomain: slugify(values.careersSubdomain as string).replace(/-+$/, ''),
      tagline: (values.tagline as string) ?? '',
      sector: (values.sector as string) ?? '',
      foundedYear: (values.foundedYear as number | null) ?? null,
      hqAddress: (values.hqAddress as string) ?? '',
      companyAbout: (values.companyAbout as string) ?? '',
      websiteUrl: (values.websiteUrl as string) ?? '',
      linkedinUrl: (values.linkedinUrl as string) ?? '',
      legalUrl: (values.legalUrl as string) ?? '',
      privacyUrl: (values.privacyUrl as string) ?? '',
      replyToEmail: (values.replyToEmail as string) ?? '',
      primaryColor: values.primaryColor as string,
      secondaryColor: values.secondaryColor as string,
      accentColor: values.accentColor as string,
      backgroundColor: values.backgroundColor as string,
      textColor: values.textColor as string,
      showSalary: values.showSalary as boolean,
      logo: logoFile,
      hero: heroFile,
    };

    // Compared against what was loaded, so a text left alone is never sent
    // back through the translator and never costs a call.
    const norm = (value: unknown): string => ((value as string | null) ?? '').trim();
    const changed = TRANSLATABLE_FIELDS.filter((field) => norm(payload[field.key]) !== norm(settings?.[field.key]));
    const hasText = TRANSLATABLE_FIELDS.some((field) => norm(payload[field.key]) !== '');

    updateSettings.mutate(payload, {
      onSuccess: () => {
        setLogoFile(null);
        setHeroFile(null);
        message.success(t('SETTINGS.CAREERS_PAGE.SAVED'));

        if (changed.length > 0 && hasText) {
          askToTranslate(changed.map((field) => t(field.label)));
        }
      },
      onError: (e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.SAVE_ERROR'))),
    });
  };

  const translateNow = () =>
    translatePage
      .mutateAsync(CONTENT_LANGUAGES.map((language) => language.id))
      .then(() => message.success(t('SETTINGS.CAREERS_PAGE.TRANSLATED')))
      .catch((e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.TRANSLATE_ERROR'))));

  // Nothing is translated behind the client's back: the save says what
  // changed and asks. Answering no leaves the other languages as they were.
  const askToTranslate = (changedLabels: string[]) => {
    Modal.confirm({
      title: t('SETTINGS.CAREERS_PAGE.TRANSLATE_TITLE'),
      icon: <Icon icon={['fas', 'robot']} />,
      content: t('SETTINGS.CAREERS_PAGE.TRANSLATE_BODY', { fields: changedLabels.join(', ') }),
      okText: t('SETTINGS.CAREERS_PAGE.TRANSLATE_OK'),
      cancelText: t('SETTINGS.CAREERS_PAGE.TRANSLATE_SKIP'),
      // The whole set goes over: the API skips the account's own language,
      // and a language that was never translated gets filled on the way.
      onOk: () =>
        translatePage
          .mutateAsync(CONTENT_LANGUAGES.map((language) => language.id))
          .then(() => message.success(t('SETTINGS.CAREERS_PAGE.TRANSLATED')))
          // Resolving anyway closes the dialog: the message says what failed,
          // and the texts are saved either way.
          .catch((e) => message.error(apiErrorMessage(e, t('SETTINGS.CAREERS_PAGE.TRANSLATE_ERROR')))),
    });
  };

  if (isError) return <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />;

  return (
    <div className={className}>
      <div className="page-head">
        <div className="page-head-text">
          <h2 className="page-title">{t('SETTINGS.CAREERS_PAGE.TITLE')}</h2>
          <p className="page-intro">{t('SETTINGS.CAREERS_PAGE.INTRO')}</p>
        </div>
        <a className="preview-link" href={publicUrl} target="_blank" rel="noreferrer">
          <Icon icon={['fas', 'arrow-up-right-from-square']} /> {t('SETTINGS.CAREERS_PAGE.VIEW_PUBLIC')}
        </a>
      </div>

      <Spin spinning={isLoading}>
        <Form form={form} layout="vertical" initialValues={{ careersMode: 'jobs', showSalary: true }}>
          {isSourceLanguage && (
            <Panel padding="20px 24px" className="section-panel">
              <div className="section-title">{t('SETTINGS.CAREERS_PAGE.MODE_LABEL')}</div>
              <Form.Item name="careersMode" noStyle>
                <input type="hidden" />
              </Form.Item>
              <div className="mode-cards">
                <div
                  className={`mode-card${mode === 'company' ? ' selected' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => form.setFieldsValue({ careersMode: 'company' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') form.setFieldsValue({ careersMode: 'company' });
                  }}
                >
                  <div className="mode-card-title">
                    <Icon icon={['fas', 'building']} /> {t('SETTINGS.CAREERS_PAGE.MODE_COMPANY')}
                  </div>
                  <div className="mode-card-desc">{t('SETTINGS.CAREERS_PAGE.MODE_COMPANY_DESC')}</div>
                </div>
                <div
                  className={`mode-card${mode === 'jobs' ? ' selected' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => form.setFieldsValue({ careersMode: 'jobs' })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') form.setFieldsValue({ careersMode: 'jobs' });
                  }}
                >
                  <div className="mode-card-title">
                    <Icon icon={['fas', 'list']} /> {t('SETTINGS.CAREERS_PAGE.MODE_JOBS')}
                  </div>
                  <div className="mode-card-desc">{t('SETTINGS.CAREERS_PAGE.MODE_JOBS_DESC')}</div>
                </div>
              </div>
            </Panel>
          )}

          {isSourceLanguage && (
            <Panel padding="20px 24px" className="section-panel">
              <div className="section-title">{t('SETTINGS.CAREERS_PAGE.SECTION_POSTINGS')}</div>
              <div className="switch-row">
                <div className="switch-text">
                  <div className="switch-label">{t('SETTINGS.CAREERS_PAGE.SHOW_SALARY')}</div>
                  <div className="switch-hint">{t('SETTINGS.CAREERS_PAGE.SHOW_SALARY_HINT')}</div>
                </div>
                <Form.Item name="showSalary" valuePropName="checked" noStyle>
                  <Switch />
                </Form.Item>
              </div>
            </Panel>
          )}

          <div className="lang-bar">
            <div className="lang-bar-text">
              <div className="lang-bar-title">{t('SETTINGS.CAREERS_PAGE.SECTION_TRANSLATIONS')}</div>
              <div className="lang-bar-hint">
                {isSourceLanguage
                  ? t('SETTINGS.CAREERS_PAGE.TRANSLATION_SOURCE')
                  : editedTranslation
                  ? t('SETTINGS.CAREERS_PAGE.TRANSLATION_UPDATED', {
                      date: editedTranslation.updatedAt
                        ? new Date(editedTranslation.updatedAt).toLocaleDateString(i18n.language)
                        : '',
                    })
                  : t('SETTINGS.CAREERS_PAGE.TRANSLATION_MISSING')}
              </div>
            </div>
            <Radio.Group
              value={editedLanguage}
              onChange={(e) => setEditLanguage(e.target.value)}
              optionType="button"
              buttonStyle="solid"
            >
              {CONTENT_LANGUAGES.map((language) => (
                <Radio.Button key={language.code} value={language.code}>
                  {t(`LANGUAGES.${language.code.toUpperCase()}`)}
                </Radio.Button>
              ))}
            </Radio.Group>
            <Button
              className="ai-button"
              icon={<Icon icon={['fas', 'robot']} />}
              loading={translatePage.isLoading}
              onClick={translateNow}
            >
              {t('SETTINGS.CAREERS_PAGE.TRANSLATE_NOW')}
            </Button>
          </div>

          <Panel padding="20px 24px" className="section-panel">
            <div className="section-title">{t('SETTINGS.CAREERS_PAGE.SECTION_IDENTITY')}</div>
            {isSourceLanguage && (
              <>
                <div className="upload-row">
                  <div className="upload-preview logo">
                    {logoPreview ? (
                      <img src={logoPreview} alt={t('SETTINGS.CAREERS_PAGE.LOGO')} />
                    ) : (
                      <Icon icon={['fas', 'image']} className="upload-placeholder-icon" />
                    )}
                  </div>
                  <div className="upload-meta">
                    <div className="upload-label">{t('SETTINGS.CAREERS_PAGE.LOGO')}</div>
                    <div className="upload-hint">{t('SETTINGS.CAREERS_PAGE.LOGO_HINT')}</div>
                  </div>
                  <Upload
                    accept="image/png,image/jpeg,image/gif,image/svg+xml"
                    showUploadList={false}
                    beforeUpload={(file) => {
                      setLogoFile(file);
                      return false;
                    }}
                  >
                    <Button>{t('SETTINGS.CAREERS_PAGE.UPLOAD')}</Button>
                  </Upload>
                </div>
                <Form.Item
                  name="careersSubdomain"
                  label={t('SETTINGS.CAREERS_PAGE.SLUG')}
                  normalize={slugify}
                  extra={
                    slugTaken && slugCheck.data?.suggestion ? (
                      <span className="slug-taken">
                        {t('SETTINGS.CAREERS_PAGE.SLUG_TAKEN')}{' '}
                        <span
                          className="slug-suggestion"
                          role="button"
                          tabIndex={0}
                          onClick={() => form.setFieldsValue({ careersSubdomain: slugCheck.data?.suggestion })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              form.setFieldsValue({ careersSubdomain: slugCheck.data?.suggestion });
                            }
                          }}
                        >
                          {t('SETTINGS.CAREERS_PAGE.SLUG_USE_SUGGESTION', { slug: slugCheck.data.suggestion })}
                        </span>
                      </span>
                    ) : (
                      t('SETTINGS.CAREERS_PAGE.SLUG_HINT')
                    )
                  }
                >
                  <Input
                    maxLength={255}
                    addonBefore={publicBase}
                    addonAfter={
                      <span
                        role="button"
                        tabIndex={0}
                        className="open-public-site"
                        title={publicUrl}
                        onClick={() => window.open(publicUrl, '_blank', 'noopener,noreferrer')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ')
                            window.open(publicUrl, '_blank', 'noopener,noreferrer');
                        }}
                      >
                        <Icon icon={['fas', 'arrow-up-right-from-square']} />
                      </span>
                    }
                    placeholder={slugify(settings?.companyName ?? '')}
                  />
                </Form.Item>
              </>
            )}
            <Form.Item name="tagline" label={t('SETTINGS.CAREERS_PAGE.TAGLINE')}>
              <Input maxLength={255} placeholder={t('SETTINGS.CAREERS_PAGE.TAGLINE_PLACEHOLDER')} />
            </Form.Item>
            <div className="field-grid">
              <Form.Item name="sector" label={t('SETTINGS.CAREERS_PAGE.SECTOR')}>
                <Input maxLength={255} placeholder="Horeca" />
              </Form.Item>
              {isSourceLanguage && (
                <Form.Item name="foundedYear" label={t('SETTINGS.CAREERS_PAGE.FOUNDED_YEAR')}>
                  <InputNumber min={1800} max={new Date().getFullYear()} style={{ width: '100%' }} />
                </Form.Item>
              )}
            </div>
            <Form.Item name="hqAddress" label={t('SETTINGS.CAREERS_PAGE.HQ_ADDRESS')}>
              <Input maxLength={500} />
            </Form.Item>
          </Panel>

          {isSourceLanguage && (
            <Panel padding="20px 24px" className="section-panel">
              <div className="section-title">{t('SETTINGS.CAREERS_PAGE.SECTION_COLORS')}</div>
              <div className="colors-grid">
                {COLOR_FIELDS.map((field) => (
                  <div className="color-cell" key={field}>
                    <Form.Item name={field} noStyle>
                      <input className="color-input" type="color" />
                    </Form.Item>
                    <span className="color-label">
                      {t(`SETTINGS.CAREERS_PAGE.COLOR_${field.replace('Color', '').toUpperCase()}`)}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <Panel padding="20px 24px" className="section-panel">
            <div className="section-head">
              <div className="section-title">{t('SETTINGS.CAREERS_PAGE.SECTION_CONTENT')}</div>
              {isSourceLanguage && (
                <Button
                  className="ai-button"
                  icon={<Icon icon={['fas', 'robot']} />}
                  loading={generateContent.isLoading}
                  onClick={generateWithAi}
                >
                  {t('SETTINGS.CAREERS_PAGE.AI_GENERATE')}
                </Button>
              )}
            </div>
            {mode === 'jobs' && (
              <Alert
                className="company-only-hint"
                type="info"
                showIcon
                message={t('SETTINGS.CAREERS_PAGE.COMPANY_ONLY_HINT')}
              />
            )}
            <Alert
              className="company-only-hint"
              type="info"
              showIcon
              icon={<Icon icon={['fas', 'robot']} />}
              message={t('SETTINGS.CAREERS_PAGE.AI_TRANSLATION_NOTICE')}
            />
            <Form.Item name="companyAbout" label={t('SETTINGS.CAREERS_PAGE.ABOUT')}>
              <Input.TextArea rows={5} maxLength={5000} showCount />
            </Form.Item>
            {isSourceLanguage && (
              <>
                <div className="upload-row">
                  <div className="upload-preview hero">
                    {heroPreview ? (
                      <img src={heroPreview} alt={t('SETTINGS.CAREERS_PAGE.HERO')} />
                    ) : (
                      <Icon icon={['fas', 'image']} className="upload-placeholder-icon" />
                    )}
                  </div>
                  <div className="upload-meta">
                    <div className="upload-label">{t('SETTINGS.CAREERS_PAGE.HERO')}</div>
                    <div className="upload-hint">{t('SETTINGS.CAREERS_PAGE.HERO_HINT')}</div>
                  </div>
                  <Upload
                    accept="image/png,image/jpeg,image/webp"
                    showUploadList={false}
                    beforeUpload={(file) => {
                      setHeroFile(file);
                      return false;
                    }}
                  >
                    <Button>{t('SETTINGS.CAREERS_PAGE.UPLOAD')}</Button>
                  </Upload>
                  <Button icon={<Icon icon={['fas', 'image']} />} onClick={openPhotoSuggestions}>
                    {t('SETTINGS.CAREERS_PAGE.PHOTO_SUGGESTIONS')}
                  </Button>
                </div>
              </>
            )}
          </Panel>

          {isSourceLanguage && (
            <Panel padding="20px 24px" className="section-panel">
              <div className="section-title">{t('SETTINGS.CAREERS_PAGE.SECTION_LINKS')}</div>
              <div className="field-grid">
                <Form.Item name="websiteUrl" label={t('SETTINGS.CAREERS_PAGE.WEBSITE')} rules={[{ type: 'url' }]}>
                  <Input maxLength={500} placeholder="https://" />
                </Form.Item>
                <Form.Item name="linkedinUrl" label={t('SETTINGS.CAREERS_PAGE.LINKEDIN')} rules={[{ type: 'url' }]}>
                  <Input maxLength={500} placeholder="https://" />
                </Form.Item>
                <Form.Item name="legalUrl" label={t('SETTINGS.CAREERS_PAGE.LEGAL')} rules={[{ type: 'url' }]}>
                  <Input maxLength={500} placeholder="https://" />
                </Form.Item>
                <Form.Item name="privacyUrl" label={t('SETTINGS.CAREERS_PAGE.PRIVACY')} rules={[{ type: 'url' }]}>
                  <Input maxLength={500} placeholder="https://" />
                </Form.Item>
              </div>
              <Form.Item name="replyToEmail" label={t('SETTINGS.CAREERS_PAGE.REPLY_TO')} rules={[{ type: 'email' }]}>
                <Input maxLength={255} placeholder="jobs@" />
              </Form.Item>
            </Panel>
          )}

          <div className="save-bar">
            <Button
              type="primary"
              size="large"
              loading={updateSettings.isLoading || updateTranslation.isLoading}
              onClick={save}
            >
              {isSourceLanguage
                ? t('SETTINGS.CAREERS_PAGE.SAVE')
                : t('SETTINGS.CAREERS_PAGE.SAVE_TRANSLATION', {
                    language: t(`LANGUAGES.${editedLanguage.toUpperCase()}`),
                  })}
            </Button>
          </div>
        </Form>
      </Spin>

      <Modal
        title={t('SETTINGS.CAREERS_PAGE.PHOTO_SUGGESTIONS')}
        visible={photosOpen}
        onCancel={() => setPhotosOpen(false)}
        footer={null}
        width={720}
        getContainer={false}
      >
        <Input
          value={photoQuery}
          onChange={(e) => setPhotoQuery(e.target.value)}
          placeholder={t('SETTINGS.CAREERS_PAGE.PHOTO_SEARCH_PLACEHOLDER')}
          prefix={<Icon icon={['fas', 'magnifying-glass']} className="photo-search-icon" />}
          allowClear
          style={{ marginBottom: 16 }}
        />
        {photosError && <Alert type="warning" showIcon message={photosError} style={{ marginBottom: 12 }} />}
        <Spin spinning={photos.isFetching || setHero.isLoading}>
          <div className="pexels-grid">
            {(photos.data ?? []).map((photo) => (
              <div
                className="pexels-cell"
                key={photo.id}
                role="button"
                tabIndex={0}
                onClick={() => pickPhoto(photo.url)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') pickPhoto(photo.url);
                }}
              >
                {photo.thumb && <img src={photo.thumb} alt={photo.alt} loading="lazy" />}
                <span className="pexels-credit">{photo.photographer}</span>
              </div>
            ))}
          </div>
          {!photos.isFetching && !photosError && (photos.data ?? []).length === 0 && (
            <div className="pexels-empty">{t('COMMON.SEARCH')}</div>
          )}
        </Spin>
        <div className="pexels-attribution">{t('SETTINGS.CAREERS_PAGE.PHOTOS_BY_PEXELS')}</div>
      </Modal>
    </div>
  );
};

const CareersPageSettingsStyled = styled(CareersPageSettings)`
  max-width: 860px;

  .page-head {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .page-head-text {
    flex: 1;
    min-width: 240px;
  }

  .page-title {
    font-weight: 800;
    margin: 0;
  }

  .page-intro {
    color: ${colors.grey};
    margin: 6px 0 0;
  }

  .preview-link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    white-space: nowrap;
    margin-top: 6px;
  }

  .section-panel {
    margin-bottom: 14px;
  }

  .section-title {
    font-size: 16px;
    font-weight: 800;
    margin-bottom: 16px;
  }

  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .switch-label {
    font-weight: 600;
  }

  .switch-hint {
    color: ${colors.grey};
    font-size: 13px;
    margin-top: 2px;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;

    .section-title {
      flex: 1;
      min-width: 160px;
    }
  }

  .ai-button {
    border-radius: 10px;
    font-weight: 600;

    svg {
      margin-right: 6px;
    }
  }

  .mode-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 12px;
  }

  .mode-card {
    border: 1.5px solid ${colors.greyLight};
    border-radius: 12px;
    padding: 16px;
    cursor: pointer;

    &.selected {
      border-color: ${colors.green};
      background: ${colors.greenExtraLight ?? '#ECFFF6'};
    }
  }

  .mode-card-title {
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .mode-card-desc {
    color: ${colors.grey};
    font-size: 13px;
    margin-top: 6px;
  }

  .upload-row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 18px;
    flex-wrap: wrap;
  }

  .upload-preview {
    border: 1px solid ${colors.greyLight};
    border-radius: 12px;
    background: #f9fafb;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex-shrink: 0;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    &.logo {
      width: 64px;
      height: 64px;

      img {
        object-fit: contain;
      }
    }

    &.hero {
      width: 148px;
      height: 84px;
    }
  }

  .upload-placeholder-icon {
    color: ${colors.greyLight};
    font-size: 20px;
  }

  .upload-meta {
    flex: 1;
    min-width: 160px;
  }

  .upload-label {
    font-weight: 600;
  }

  .upload-hint {
    color: ${colors.grey};
    font-size: 12px;
    margin-top: 2px;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0 16px;
  }

  .colors-grid {
    display: flex;
    gap: 24px;
    flex-wrap: wrap;
  }

  .color-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .color-input {
    width: 36px;
    height: 36px;
    padding: 0;
    border: 1px solid ${colors.greyLight};
    border-radius: 8px;
    background: none;
    cursor: pointer;
  }

  .color-label {
    font-size: 13px;
    color: ${colors.blue};
    font-weight: 500;
  }

  .company-only-hint {
    margin-bottom: 16px;
  }

  .save-bar {
    display: flex;
    justify-content: flex-end;
    padding: 4px 0 24px;
  }

  .pexels-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
    min-height: 120px;
  }

  .pexels-cell {
    position: relative;
    border-radius: 10px;
    overflow: hidden;
    cursor: pointer;
    aspect-ratio: 3 / 2;
    background: ${colors.blueExtraLight};

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.15s ease;
    }

    &:hover img {
      transform: scale(1.04);
    }
  }

  .pexels-credit {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 8px 8px 6px;
    font-size: 11px;
    color: #fff;
    background: linear-gradient(transparent, rgba(31, 44, 61, 0.75));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pexels-empty {
    color: ${colors.grey};
    text-align: center;
    padding: 24px 0;
  }

  .pexels-attribution {
    margin-top: 12px;
    font-size: 12px;
    color: ${colors.grey};
    text-align: right;
  }

  .photo-search-icon {
    color: ${colors.grey};
    margin-right: 6px;
  }

  .lang-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }

  .lang-bar-text {
    flex: 1;
    min-width: 200px;
  }

  .lang-bar-title {
    font-weight: 800;
  }

  .lang-bar-hint {
    color: ${colors.grey};
    font-size: 13px;
    margin-top: 2px;
  }

  .slug-taken {
    color: ${colors.orange};
  }

  .slug-suggestion {
    color: ${colors.green};
    font-weight: 600;
    cursor: pointer;
  }
`;

export default CareersPageSettingsStyled;
