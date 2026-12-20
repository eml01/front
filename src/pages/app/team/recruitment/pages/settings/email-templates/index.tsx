import Icon from '@/components/icon/Icon';
import { EmailTemplate, EmailTemplateType } from '@/pages/app/team/recruitment/types';
import { EmailTemplateWritePayload } from '@/pages/app/team/recruitment/types/emailTemplates';
import {
  useCreateEmailTemplate,
  useCreateEmailTemplateTranslation,
  useDeleteEmailTemplate,
  useDeleteEmailTemplateTranslation,
  useEmailTemplate,
  useEmailTemplates,
  useUpdateEmailTemplate,
  useUpdateEmailTemplateTranslation,
} from '@/pages/app/team/recruitment/hooks/useEmailTemplates';
import {
  ConfirmDelete,
  EmptyState,
  FilterRadioGroup,
  Panel,
  RichTextEditor,
  SectionLabel,
} from '@/pages/app/team/recruitment/components';
import recruitmentApi from '@/api/recruitment';
import { useAppState } from '@/hooks/use-app-state';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { apiErrorMessage, humanize } from '@/pages/app/team/recruitment/utils';
import { FormInput, FormSelect } from '@/pages/app/components/form';
import colors from '@/styles/colors';
import EmailTemplateList from './EmailTemplateList';
import { Alert, Button, Form, Modal, Select, Spin, Tag, message } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import EmailTemplateCreateModal from './EmailTemplateCreateModal';

const { Option } = Select;

// Hidden from the list: the PIN template belongs to the retired
// code-protected form, and offers are not part of the flow Shyfter uses.
const HIDDEN_TYPES = ['interview_pin', 'offer_sent'];

// These two emails carry an action button appended at send time (the editor
// cannot hold links), so the editor says so instead of showing nothing.
const CTA_TYPES: Record<string, string> = {
  interview_intake_invitation: 'INTERVIEWS.EXISTING.CONFIRM_CTA',
  trial_invitation: 'TRIAL.CHOOSE_DATE_CTA',
};

type EditorForm = {
  name: string;
  type: EmailTemplateType;
  subject: string;
  bodyHtml: string;
};

const EmailTemplatesPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const { activeDepartmentId } = useAppState();
  const { data, isLoading, isError } = useEmailTemplates({ perPage: 100 });
  const templates = useMemo(
    () => (data?.templates ?? []).filter((tpl) => !HIDDEN_TYPES.includes(tpl.type)),
    [data],
  );
  // The account language leads and doubles as the template's base content.
  const accountLangId = useMemo(
    () => CONTENT_LANGUAGES.find((l) => l.code === i18n.language.slice(0, 2))?.id ?? '3',
    [i18n.language],
  );
  const createTemplateMut = useCreateEmailTemplate();
  const updateTemplateMut = useUpdateEmailTemplate();
  const deleteTemplateMut = useDeleteEmailTemplate();
  const createTranslationMut = useCreateEmailTemplateTranslation();
  const updateTranslationMut = useUpdateEmailTemplateTranslation();
  const deleteTranslationMut = useDeleteEmailTemplateTranslation();

  const [form] = Form.useForm<EditorForm>();
  const TEMPLATE_TYPES: EmailTemplateType[] = [
    'application_received',
    'interview_invitation',
    'rejection',
    'reminder',
    'custom',
  ];
  const PLACEHOLDERS = [
    'candidate_name',
    'candidate_first_name',
    'job_title',
    'company_name',
    'stage_name',
    'interview_date',
  ];
  const watchedType = Form.useWatch('type', form);
  const typeOptions =
    watchedType && !TEMPLATE_TYPES.includes(watchedType) ? [...TEMPLATE_TYPES, watchedType] : TEMPLATE_TYPES;
  const [selectedKey, setSelectedKey] = useState<string | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [activeLang, setActiveLang] = useState<string>(accountLangId);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const keyOf = (tpl: EmailTemplate) => tpl.id ?? `default:${tpl.type}`;

  useEffect(() => {
    if (!selectedKey && templates.length) setSelectedKey(keyOf(templates[0]));
  }, [templates, selectedKey]);

  const selected = templates.find((tpl) => keyOf(tpl) === selectedKey);
  const { data: detail, isLoading: detailLoading, isError: detailError } = useEmailTemplate(selected?.id ?? undefined);
  const template = detail ?? selected;

  useEffect(() => {
    if (detailError) message.error(t('COMMON.LOAD_ERROR'));
  }, [detailError, t]);

  const activeTranslation = template?.translations?.find((tr) => tr.languageId === activeLang);
  const isAccountLang = activeLang === accountLangId;

  useEffect(() => {
    if (!template) return;
    form.setFieldsValue({
      name: template.name,
      type: template.type,
      subject: activeTranslation?.subject ?? (isAccountLang ? template.subject : ''),
      bodyHtml: activeTranslation?.bodyHtml ?? (isAccountLang ? template.bodyHtml : ''),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, activeLang]);

  useEffect(() => setActiveLang(accountLangId), [selectedKey, accountLangId]);

  // Account language first, then the other content languages.
  const langTabs = useMemo(() => {
    const ordered = [
      ...CONTENT_LANGUAGES.filter((l) => l.id === accountLangId),
      ...CONTENT_LANGUAGES.filter((l) => l.id !== accountLangId),
    ];
    return ordered.map((l) => ({ label: l.code.toUpperCase(), value: l.id }));
  }, [accountLangId]);

  const usedLangIds = template?.translations?.map((tr) => tr.languageId) ?? [];
  const availableToAdd = CONTENT_LANGUAGES.filter((l) => !usedLangIds.includes(l.id));
  const langLabel = (id: string) => CONTENT_LANGUAGES.find((l) => l.id === id)?.label ?? id;

  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));
  const onSaved = () => message.success(t('SETTINGS.EMAIL_TEMPLATES.SAVED'));

  const addLanguage = () => {
    if (!availableToAdd.length) return;
    setActiveLang(availableToAdd[0].id);
    form.setFieldsValue({ subject: '', bodyHtml: '' });
  };

  const save = () => {
    if (!template) return;
    const v = form.getFieldsValue(true) as EditorForm;
    const id = template.id;

    // No saved row yet (a built-in default): create it from what is on
    // screen, then attach the language content.
    if (!id) {
      createTemplateMut.mutate(
        { name: v.name, type: v.type, subject: v.subject, bodyHtml: v.bodyHtml, isActive: true },
        {
          onSuccess: (tpl) => {
            setSelectedKey(keyOf(tpl));
            if (tpl.id) {
              createTranslationMut.mutate(
                { templateId: tpl.id, payload: { languageId: activeLang, subject: v.subject, bodyHtml: v.bodyHtml } },
                { onSuccess: onSaved, onError },
              );
            } else {
              onSaved();
            }
          },
          onError,
        },
      );
      return;
    }

    const payload = { languageId: activeLang, subject: v.subject, bodyHtml: v.bodyHtml };
    const saveTranslation = () => {
      // A language the client never edited comes back prefilled from the
      // built-in content and carries no id: it has to be created, not updated.
      if (activeTranslation?.id) {
        updateTranslationMut.mutate(
          { templateId: id, translationId: activeTranslation.id, payload },
          { onSuccess: onSaved, onError },
        );
      } else {
        createTranslationMut.mutate({ templateId: id, payload }, { onSuccess: onSaved, onError });
      }
    };

    // The account language IS the fallback content, so it writes both.
    if (isAccountLang) {
      updateTemplateMut.mutate(
        { id, payload: { name: v.name, type: v.type, subject: v.subject, bodyHtml: v.bodyHtml } },
        { onSuccess: saveTranslation, onError },
      );
      return;
    }

    saveTranslation();
  };

  const openPreview = async () => {
    const v = form.getFieldsValue(true) as EditorForm;
    setPreviewLoading(true);
    try {
      const { response } = await recruitmentApi<{ data: { subject: string; html: string } }>(
        `${activeDepartmentId}/email-templates/preview`,
        {
          method: 'POST',
          body: JSON.stringify({ type: v.type, subject: v.subject, bodyHtml: v.bodyHtml, languageId: activeLang }),
        },
      );
      setPreview(response.data);
    } catch (e) {
      message.error(apiErrorMessage(e, t('SETTINGS.EMAIL_TEMPLATES.PREVIEW_ERROR')));
    } finally {
      setPreviewLoading(false);
    }
  };

  const removeLanguage = () => {
    if (!template?.id || !activeTranslation) return;
    deleteTranslationMut.mutate(
      { templateId: template.id, translationId: activeTranslation.id },
      { onSuccess: () => setActiveLang(accountLangId), onError },
    );
  };

  const createTemplate = (payload: EmailTemplateWritePayload, callbacks: MutationCallbacks) => {
    createTemplateMut.mutate(payload, {
      onSuccess: (tpl) => {
        setSelectedKey(keyOf(tpl));
        callbacks.onSuccess();
      },
      onError: callbacks.onError,
    });
  };

  const saving =
    createTemplateMut.isLoading ||
    updateTemplateMut.isLoading ||
    createTranslationMut.isLoading ||
    updateTranslationMut.isLoading;

  if (isLoading) {
    return (
      <div className={className}>
        <Spin className="centered-spin" />
      </div>
    );
  }
  if (isError) return <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} style={{ marginTop: 16 }} />;

  return (
    <div className={className}>
      {templates.length === 0 ? (
        <EmptyState icon={['fas', 'envelope']} title={t('EMPTY.EMAIL_TEMPLATES.TITLE')} description={t('EMPTY.EMAIL_TEMPLATES.DESC')} />
      ) : (
        <div className="layout">
          <EmailTemplateList
            templates={templates}
            selectedKey={selectedKey}
            keyOf={keyOf}
            onSelect={setSelectedKey}
            onCreate={() => setCreateOpen(true)}
          />

          <div className="editor-area">
            <div className="editor-pane">
              <Panel padding={20}>
                {(selected?.id && detailLoading) || !template ? (
                  <Spin className="centered-spin" />
                ) : (
                  <>
                    <Form form={form} layout="vertical">
                      <div className="template-head">
                        <div className="template-title">
                          {t(`EMAIL_TEMPLATE_TYPE.${template.type.toUpperCase()}`, humanize(template.type))}
                        </div>
                        <div className="template-hint">
                          {t(`EMAIL_TEMPLATE_HINT.${template.type.toUpperCase()}`, '')}
                        </div>
                      </div>

                      {template.type === 'custom' && (
                        <>
                          <div className="eyebrow" style={{ margin: '16px 0 10px' }}>
                            <SectionLabel>{t('SETTINGS.EMAIL_TEMPLATES.SECTION_DETAILS')}</SectionLabel>
                            <span className="eyebrow-line" />
                          </div>
                          <FormInput name="name" label={t('SETTINGS.EMAIL_TEMPLATES.NAME')} />
                          <FormSelect
                            name="type"
                            label={t('SETTINGS.EMAIL_TEMPLATES.TYPE')}
                            selectProps={{ allowClear: false }}
                          >
                            {typeOptions.map((ty) => (
                              <Option key={ty} value={ty}>
                                {t(`EMAIL_TEMPLATE_TYPE.${ty.toUpperCase()}`, humanize(ty))}
                              </Option>
                            ))}
                          </FormSelect>
                        </>
                      )}

                      <div className="eyebrow">
                        <SectionLabel>{t('SETTINGS.EMAIL_TEMPLATES.SECTION_CONTENT')}</SectionLabel>
                        <span className="eyebrow-line" />
                      </div>

                      {/* The language picker only swaps the content below. */}
                      <div className="lang-bar">
                        <FilterRadioGroup
                          value={activeLang}
                          onChange={(e) => setActiveLang(e.target.value)}
                          options={langTabs}
                        />
                        {activeTranslation && !isAccountLang && (
                          <ConfirmDelete onConfirm={removeLanguage}>
                            <Button type="text" danger size="small" icon={<Icon icon={['fas', 'trash-can']} />}>
                              {t('COMMON.DELETE')}
                            </Button>
                          </ConfirmDelete>
                        )}
                      </div>
                      <FormInput name="subject" label={t('SETTINGS.EMAIL_TEMPLATES.SUBJECT')} />
                      <Form.Item name="bodyHtml" label={t('SETTINGS.EMAIL_TEMPLATES.BODY')}>
                        <RichTextEditor minHeight={240} />
                      </Form.Item>
                      {CTA_TYPES[template.type] && (
                        <div className="cta-note">
                          <Icon icon={['fas', 'circle-info']} className="cta-note-icon" />
                          <span>
                            {t('SETTINGS.EMAIL_TEMPLATES.CTA_NOTE', { label: t(CTA_TYPES[template.type]) })}
                          </span>
                        </div>
                      )}
                      <Button
                        className="preview-button"
                        icon={<Icon icon={['fas', 'eye']} />}
                        loading={previewLoading}
                        onClick={openPreview}
                      >
                        {t('SETTINGS.EMAIL_TEMPLATES.PREVIEW')}
                      </Button>
                      <div className="placeholders-block">
                        <span className="placeholders-label">{t('SETTINGS.EMAIL_TEMPLATES.PLACEHOLDERS')}:</span>
                        <div className="placeholder-tags">
                          {PLACEHOLDERS.map((p) => (
                            <Tag className="placeholder-tag" key={p}>{`{{${p}}}`}</Tag>
                          ))}
                        </div>
                      </div>

                      <div className="actions-row">
                        <Button type="primary" loading={saving} onClick={save}>
                          {t('COMMON.SAVE')}
                        </Button>
                        {template.type === 'custom' && template.id && (
                          <ConfirmDelete
                            onConfirm={() =>
                              deleteTemplateMut.mutate(template.id as string, {
                                onSuccess: () => setSelectedKey(undefined),
                                onError,
                              })
                            }
                          >
                            <Button danger type="text" icon={<Icon icon={['fas', 'trash-can']} />}>
                              {t('SETTINGS.EMAIL_TEMPLATES.DELETE_TEMPLATE')}
                            </Button>
                          </ConfirmDelete>
                        )}
                      </div>
                    </Form>
                  </>
                )}
              </Panel>
            </div>
          </div>
        </div>
      )}

      <Modal
        visible={!!preview}
        onCancel={() => setPreview(null)}
        title={preview?.subject}
        width={720}
        centered
        bodyStyle={{ padding: 0, maxHeight: 'calc(100vh - 220px)', overflow: 'hidden' }}
        footer={null}
      >
        {preview && (
          <iframe
            srcDoc={preview.html}
            title="email-preview"
            style={{ width: '100%', height: 'calc(100vh - 240px)', border: 'none', display: 'block' }}
          />
        )}
      </Modal>

      <EmailTemplateCreateModal
        visible={createOpen}
        submitting={createTemplateMut.isLoading}
        onCreate={createTemplate}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
};

const EmailTemplatesPageStyled = styled(EmailTemplatesPage)`
  .template-head {
    margin-bottom: 4px;
  }

  .template-title {
    font-size: 17px;
    font-weight: 700;
  }

  .template-hint {
    font-size: 13px;
    color: #667085;
    margin-top: 4px;
    line-height: 1.5;
  }

  .lang-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
  }

  .cta-note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 10px 0 12px;
    padding: 10px 12px;
    background: #ecfdf3;
    border: 1px solid #b7ebc9;
    border-radius: 10px;
    font-size: 13px;
    color: #1a7f4b;
    line-height: 1.5;
  }

  .cta-note-icon {
    margin-top: 2px;
  }

  .preview-button {
    margin-bottom: 18px;
  }

  /* The editor shows the message as the candidate reads it: normal weight,
     comfortable line height, no code-like density. */
  .rich-text-editor .ProseMirror,
  .rich-text-editor .ql-editor {
    font-weight: 400;
    font-size: 14.5px;
    line-height: 1.6;
    color: #1f2c3d;
  }

  .rich-text-editor strong {
    font-weight: 600;
  }

  .centered-spin {
    display: block;
    margin: 40px auto;
  }

  .layout {
    display: flex;
    gap: 20px;
    align-items: flex-start;
  }

  .editor-area {
    flex: 1;
    display: flex;
    gap: 16px;
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .editor-pane {
    flex: 1 1 420px;
    min-width: 0;

    .ant-form-item {
      margin-bottom: 12px;
    }
  }

  .lang-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .lang-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .eyebrow {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 32px 0 10px;
  }

  .eyebrow-line {
    flex: 1;
    border-top: 1px dashed #d0d0d0;
  }

  .placeholders-block {
    margin-bottom: 12px;
  }

  .placeholders-label {
    font-size: 12px;
    color: ${colors.grey};
  }

  .placeholder-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  .placeholder-tag {
    margin: 0;
    font-family: monospace;
  }

  .branding-row {
    display: flex;
    gap: 24px;
  }

  .color-input {
    width: 48px;
    height: 32px;
    border: none;
    background: none;
    cursor: pointer;
  }

  .actions-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8px;
  }
`;

export default EmailTemplatesPageStyled;
