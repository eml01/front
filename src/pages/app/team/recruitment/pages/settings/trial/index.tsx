import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { Panel, RichTextEditor } from '@/pages/app/team/recruitment/components';
import { getTrialContractPreview, getTrialEmailPreview } from '@/pages/app/team/recruitment/api/trial';
import {
  useTranslateTrialContract,
  useTrialSettings,
  useUpdateTrialContractTranslation,
  useUpdateTrialSettings,
} from '@/pages/app/team/recruitment/hooks/useTrial';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import colors from '@/styles/colors';
import { Alert, Button, Modal, Radio, Spin, Switch, Tag, Tooltip, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';

const DURATION_PILLS = [120, 240, 360, 480];
const REQUIRED_INFO: { key: string; icon: [string, string] }[] = [
  { key: 'niss', icon: ['fas', 'address-card'] },
  { key: 'id_card', icon: ['fas', 'image'] },
  { key: 'iban', icon: ['fas', 'money-bill'] },
  { key: 'photo', icon: ['fas', 'camera'] },
];
// Rendered as tags in code: putting {{...}} inside a translation string makes
// i18next swallow them as its own interpolation placeholders.
const TEMPLATE_VARIABLES = [
  'candidate_name',
  'candidate_address',
  'candidate_niss',
  'company_name',
  'company_address',
  'company_representative',
  'job_title',
  'trial_date',
  'trial_duration',
  'trial_location',
  'today_date',
];

const TrialSettingsPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const history = useHistory();
  const location = useLocation();
  const { data: settings, isLoading, isError } = useTrialSettings();
  const update = useUpdateTrialSettings();
  const translateContract = useTranslateTrialContract();
  const saveTranslation = useUpdateTrialContractTranslation();
  const { activeDepartmentId } = useAppState();

  const [enabled, setEnabled] = useState(false);
  const [duration, setDuration] = useState(240);
  const [requiredInfo, setRequiredInfo] = useState<string[]>([]);
  const [contractTemplate, setContractTemplate] = useState('');
  // Which language the editor is showing. Null until the settings land, since
  // the source language comes with them.
  const [contractLanguage, setContractLanguage] = useState<string | null>(null);

  const [emailPreview, setEmailPreview] = useState<{ subject: string; html: string } | null>(null);
  const [emailPreviewLoading, setEmailPreviewLoading] = useState(false);
  const [contractPreview, setContractPreview] = useState<string | null>(null);
  const [contractPreviewLoading, setContractPreviewLoading] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.trialEnabled);
    setDuration(settings.defaultDurationMinutes);
    setRequiredInfo(settings.requiredInfo ?? []);
  }, [settings]);

  // The account's own language holds the contract the client writes; the
  // others hold a translation they can correct. Switching swaps the editor.
  const sourceLanguage = settings?.languageCode ?? CONTENT_LANGUAGES[0].code;
  const editedLanguage = contractLanguage ?? sourceLanguage;
  const isSourceContract = editedLanguage === sourceLanguage;
  const editedLanguageId = CONTENT_LANGUAGES.find((language) => language.code === editedLanguage)?.id;
  const editedTranslation = settings?.translations?.find((tr) => tr.languageId === editedLanguageId) ?? null;

  useEffect(() => {
    if (!settings) return;
    setContractTemplate(
      (isSourceContract ? settings.contractTemplate : editedTranslation?.contractTemplate) ?? '',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, editedLanguage]);

  const save = () => {
    // Editing a translation writes that language alone: the switch, the
    // duration and the required info belong to the trial, not to a language.
    if (!isSourceContract && editedLanguageId) {
      saveTranslation.mutate(
        { languageId: editedLanguageId, contractTemplate: contractTemplate || null },
        {
          onSuccess: () => message.success(t('COMMON.SAVED')),
          onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
        },
      );

      return;
    }

    update.mutate(
      {
        trialEnabled: enabled,
        defaultDurationMinutes: duration,
        contractTemplate: contractTemplate || null,
        requiredInfo,
      },
      {
        onSuccess: () => message.success(t('COMMON.SAVED')),
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
      },
    );
  };

  const translateNow = () =>
    translateContract
      .mutateAsync(CONTENT_LANGUAGES.map((language) => language.id))
      .then(() => message.success(t('TRIAL.SETTINGS.CONTRACT_TRANSLATED')))
      .catch((e) => message.error(apiErrorMessage(e, t('TRIAL.SETTINGS.CONTRACT_TRANSLATE_ERROR'))));

  const openEmailPreview = async () => {
    setEmailPreviewLoading(true);
    try {
      setEmailPreview(await getTrialEmailPreview(activeDepartmentId as string));
    } catch (e) {
      message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));
    } finally {
      setEmailPreviewLoading(false);
    }
  };

  // Previews the editor's CURRENT content, saved or not.
  const openContractPreview = async () => {
    setContractPreviewLoading(true);
    try {
      setContractPreview((await getTrialContractPreview(activeDepartmentId as string, contractTemplate || null)).html);
    } catch (e) {
      message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));
    } finally {
      setContractPreviewLoading(false);
    }
  };

  // The real public slot-choice page in sample mode, branded via the
  // department's careers config.
  const openSlotPreview = () =>
    window.open(
      `/trial/preview?d=${encodeURIComponent(activeDepartmentId ?? '')}&dur=${duration}&lng=${i18n.language.slice(
        0,
        2,
      )}`,
      '_blank',
      'noopener',
    );


  const durationLabel = (d: number) =>
    d >= 480 ? t('TRIAL.SETTINGS.DAY_LABEL') : d < 60 ? `${d} min` : `${Math.floor(d / 60)} h`;
  const pills = DURATION_PILLS.includes(duration)
    ? DURATION_PILLS
    : [...DURATION_PILLS, duration].sort((a, b) => a - b);

  const toggleInfo = (key: string) =>
    setRequiredInfo((prev) => (prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key]));

  if (isLoading) return <Spin style={{ display: 'block', margin: '48px auto' }} />;
  if (isError) return <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />;

  return (
    <div className={className}>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('TRIAL.SETTINGS.TITLE')}</h1>
          <div className="page-subtitle">{t('TRIAL.SETTINGS.SUBTITLE')}</div>
        </div>
        <Button className="save-cta" loading={update.isLoading || saveTranslation.isLoading} onClick={save}>
          {t('COMMON.SAVE')}
        </Button>
      </div>

      <Panel padding="18px 22px" className="toggle-card">
        <span className="toggle-icon">
          <Icon icon={['fas', 'stopwatch']} />
        </span>
        <div className="toggle-text">
          <div className="toggle-title">
            {t('TRIAL.SETTINGS.TOGGLE_TITLE')}
            <span className={`state-chip${enabled ? ' on' : ''}`}>
              {enabled ? t('TRIAL.SETTINGS.ENABLED_CHIP') : t('TRIAL.SETTINGS.DISABLED_CHIP')}
            </span>
          </div>
          <div className="toggle-desc">{t('TRIAL.SETTINGS.TOGGLE_DESC')}</div>
        </div>
        <Switch checked={enabled} onChange={setEnabled} />
      </Panel>

      {enabled && (
        <div className="columns">
          <div className="col-main">
            <Panel padding="20px 24px" className="section-panel">
              <div className="section-title">{t('TRIAL.SETTINGS.DEFAULT_DURATION')}</div>
              <div className="section-hint">{t('TRIAL.SETTINGS.DURATION_HINT')}</div>
              <div className="pill-row">
                {pills.map((d) => (
                  <button
                    type="button"
                    key={d}
                    className={`pill${duration === d ? ' active' : ''}`}
                    onClick={() => setDuration(d)}
                  >
                    {durationLabel(d)}
                  </button>
                ))}
              </div>
            </Panel>

            <Panel padding="20px 24px" className="section-panel">
              <div className="section-head">
                <div>
                  <div className="section-title">{t('TRIAL.SETTINGS.REQUIRED_INFO')}</div>
                  <div className="section-hint">{t('TRIAL.SETTINGS.INFO_HINT')}</div>
                </div>
                <span className="count-chip">
                  {t('TRIAL.SETTINGS.INFO_COUNT', { count: requiredInfo.length, total: REQUIRED_INFO.length })}
                </span>
              </div>
              <div className="info-grid">
                {REQUIRED_INFO.map(({ key, icon }) => {
                  const checked = requiredInfo.includes(key);
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`info-card${checked ? ' selected' : ''}`}
                      onClick={() => toggleInfo(key)}
                    >
                      <span className="info-icon">
                        <Icon icon={icon as ['fas', string]} />
                      </span>
                      <span className="info-text">
                        <span className="info-title">{t(`TRIAL.SETTINGS.INFO.${key.toUpperCase()}`)}</span>
                        <span className="info-desc">{t(`TRIAL.SETTINGS.INFO_DESC.${key.toUpperCase()}`)}</span>
                      </span>
                      <span className={`info-check${checked ? ' on' : ''}`}>
                        {checked && <Icon icon={['fas', 'check']} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel padding="20px 24px" className="section-panel">
              <div className="section-head">
                <div>
                  <div className="section-title">{t('TRIAL.SETTINGS.CONTRACT_TEMPLATE')}</div>
                  <div className="section-hint">{t('TRIAL.SETTINGS.CONTRACT_HINT')}</div>
                </div>
                <div className="contract-langs">
                  <Radio.Group
                    value={editedLanguage}
                    onChange={(e) => setContractLanguage(e.target.value)}
                    optionType="button"
                    buttonStyle="solid"
                    size="small"
                  >
                    {CONTENT_LANGUAGES.map((language) => (
                      <Radio.Button key={language.code} value={language.code}>
                        {t(`LANGUAGES.${language.code.toUpperCase()}`)}
                      </Radio.Button>
                    ))}
                  </Radio.Group>
                  <Button
                    className="translate-cta"
                    icon={<Icon icon={['fas', 'robot']} />}
                    loading={translateContract.isLoading}
                    onClick={translateNow}
                  >
                    {t('TRIAL.SETTINGS.CONTRACT_TRANSLATE')}
                  </Button>
                </div>
              </div>

              <div className="contract-lang-note">
                {isSourceContract
                  ? t('TRIAL.SETTINGS.CONTRACT_SOURCE')
                  : editedTranslation?.contractTemplate
                  ? t('TRIAL.SETTINGS.CONTRACT_TRANSLATED_ON', {
                      date: editedTranslation.updatedAt
                        ? new Date(editedTranslation.updatedAt).toLocaleDateString(i18n.language)
                        : '',
                    })
                  : t('TRIAL.SETTINGS.CONTRACT_NOT_TRANSLATED')}
              </div>
              <div className="contract-lang-note">{t('TRIAL.SETTINGS.CONTRACT_LANGUAGES_HINT')}</div>

              <RichTextEditor value={contractTemplate} onChange={setContractTemplate} minHeight={300} />
                <div className="editor-footer">
                  <Button
                    icon={<Icon icon={['fas', 'eye']} />}
                    loading={contractPreviewLoading}
                    onClick={openContractPreview}
                  >
                    {t('TRIAL.SETTINGS.CONTRACT_PREVIEW')}
                  </Button>
                </div>
                <div className="placeholders-block">
                  <span className="placeholders-label">{t('TRIAL.SETTINGS.CONTRACT_TEMPLATE_HINT')}</span>
                  <div className="placeholder-tags">
                    {TEMPLATE_VARIABLES.map((v) => (
                      <Tooltip key={v} title={t('COMMON.COPY')}>
                        <Tag
                          className="placeholder-tag"
                          onClick={() => {
                            navigator.clipboard?.writeText(`{{${v}}}`);
                            message.success(t('COMMON.COPIED'));
                          }}
                        >{`{{${v}}}`}</Tag>
                      </Tooltip>
                    ))}
                  </div>
                </div>
            </Panel>
          </div>

          <div className="col-rail">
            <Panel padding="20px 22px" className="section-panel">
              <div className="section-title">{t('TRIAL.SETTINGS.PREVIEWS_TITLE')}</div>
              <div className="section-hint">{t('TRIAL.SETTINGS.PREVIEWS_HINT')}</div>
              {[
                {
                  key: 'email',
                  icon: 'envelope',
                  label: t('TRIAL.SETTINGS.PREVIEW_EMAIL_ROW'),
                  onClick: openEmailPreview,
                },
                {
                  key: 'slot',
                  icon: 'calendar',
                  label: t('TRIAL.SETTINGS.PREVIEW_SLOT_ROW'),
                  onClick: openSlotPreview,
                },
                {
                  key: 'contract',
                  icon: 'file-lines',
                  label: t('TRIAL.SETTINGS.PREVIEW_CONTRACT_ROW'),
                  onClick: openContractPreview,
                },
              ].map((row) => (
                <button type="button" key={row.key} className="preview-row" onClick={row.onClick}>
                  <Icon icon={['fas', row.icon as 'envelope']} className="preview-icon" />
                  <span className="preview-label">{row.label}</span>
                  <Icon icon={['fas', 'arrow-up-right-from-square']} className="preview-open" />
                </button>
              ))}
            </Panel>

            <Panel padding="20px 22px" className="section-panel">
              <div className="section-title">{t('TRIAL.SETTINGS.FLOW_TITLE')}</div>
              {[1, 2, 3].map((step) => (
                <div className="flow-step" key={step}>
                  <span className="flow-number">{step}</span>
                  <span className="flow-text">{t(`TRIAL.SETTINGS.FLOW_${step}`)}</span>
                </div>
              ))}
              <div className="flow-note">
                <Icon icon={['fas', 'shield-halved']} /> {t('TRIAL.SETTINGS.FLOW_NOTE')}
              </div>
            </Panel>
          </div>
        </div>
      )}

      <Modal
        visible={!!contractPreview}
        onCancel={() => setContractPreview(null)}
        title={t('TRIAL.SETTINGS.CONTRACT_PREVIEW')}
        width={800}
        centered
        bodyStyle={{ padding: 0, maxHeight: 'calc(100vh - 220px)', overflow: 'hidden' }}
        footer={null}
      >
        {contractPreview && (
          <iframe
            srcDoc={contractPreview}
            title="contract-preview"
            style={{ width: '100%', height: 'calc(100vh - 240px)', border: 'none', display: 'block' }}
          />
        )}
      </Modal>

      <Modal
        visible={!!emailPreview}
        onCancel={() => setEmailPreview(null)}
        title={emailPreview?.subject}
        width={720}
        centered
        bodyStyle={{ padding: 0, maxHeight: 'calc(100vh - 220px)', overflow: 'hidden' }}
        footer={null}
      >
        {emailPreview && (
          <iframe
            srcDoc={emailPreview.html}
            title="email-preview"
            style={{ width: '100%', height: 'calc(100vh - 240px)', border: 'none', display: 'block' }}
          />
        )}
      </Modal>
    </div>
  );
};

const TrialSettingsPageStyled = styled(TrialSettingsPage)`
  max-width: 1120px;

  .page-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;
  }

  .page-title {
    font-size: 22px;
    font-weight: 800;
    margin: 0 0 2px;
    color: ${rc.text};
  }

  .page-subtitle {
    color: ${rc.textMuted};
    font-size: 13.5px;
  }

  .contract-langs {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    margin-left: auto;
    flex-wrap: wrap;
  }

  .translate-cta {
    border-radius: 10px;
    font-weight: 600;

    svg {
      margin-right: 6px;
    }
  }

  .contract-lang-note {
    color: ${colors.grey};
    font-size: 12.5px;
    margin: 6px 0 0;
    text-align: right;
  }

  .save-cta {
    height: 42px;
    padding: 0 26px;
    border-radius: 12px;
    border: none;
    background: ${rc.green};
    color: ${rc.text};
    font-weight: 700;

    &:hover,
    &:focus {
      background: ${rc.greenHover};
      color: ${rc.text};
    }
  }

  .toggle-card {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
  }

  .toggle-icon {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: ${rc.tint};
    color: ${rc.teal};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex: none;
  }

  .toggle-text {
    flex: 1;
    min-width: 0;
  }

  .toggle-title {
    font-size: 15px;
    font-weight: 800;
    color: ${rc.text};
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .state-chip {
    font-size: 11.5px;
    font-weight: 700;
    padding: 2px 10px;
    border-radius: 999px;
    background: ${colors.greyLight};
    color: ${colors.grey};

    &.on {
      background: ${colors.greenExtraLight};
      color: ${colors.green};
    }
  }

  .toggle-desc {
    color: ${rc.textMuted};
    font-size: 13px;
    margin-top: 2px;
  }

  .columns {
    display: flex;
    gap: 18px;
    align-items: flex-start;
  }

  .col-main {
    flex: 1;
    min-width: 0;
  }

  .col-rail {
    width: 320px;
    flex: none;
  }

  @media (max-width: 1000px) {
    .columns {
      flex-direction: column;
    }

    .col-rail {
      width: 100%;
    }
  }

  .section-panel {
    margin-bottom: 16px;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
  }

  .section-title {
    font-size: 16px;
    font-weight: 800;
    margin-bottom: 2px;
    color: ${rc.text};
  }

  .section-hint {
    color: ${rc.textMuted};
    font-size: 13px;
    margin-bottom: 16px;
  }

  .pill-row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .pill {
    padding: 9px 22px;
    border-radius: 10px;
    border: 1px solid ${rc.line};
    background: #fff;
    color: ${rc.text};
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;

    &.active {
      /* Same green as the active nav item. */
      background: linear-gradient(135deg, ${colors.green}, #00c464);
      border-color: ${colors.green};
      color: #fff;
    }
  }

  .count-chip {
    color: ${rc.textMuted};
    font-size: 13px;
    white-space: nowrap;
  }

  .info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;

    @media (max-width: 720px) {
      grid-template-columns: 1fr;
    }
  }

  .info-card {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    padding: 14px 16px;
    border: 1px solid ${rc.line};
    border-radius: 12px;
    background: #fff;
    cursor: pointer;
    font-family: inherit;

    &.selected {
      border-color: ${rc.green};
      background: ${rc.tint};
    }
  }

  .info-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: ${colors.blueExtraLight};
    color: ${rc.teal};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  .info-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .info-title {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
  }

  .info-desc {
    font-size: 12px;
    color: ${rc.textMuted};
  }

  .info-check {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    border: 1px solid ${rc.line};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 11px;
    flex: none;

    &.on {
      background: ${colors.green};
      border-color: ${colors.green};
    }
  }

  .segmented {
    display: inline-flex;
    background: ${colors.blueExtraLight};
    border-radius: 10px;
    padding: 3px;

    button {
      border: none;
      background: transparent;
      padding: 6px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      color: ${rc.textMuted};
      cursor: pointer;
      font-family: inherit;

      &.active {
        background: #fff;
        color: ${rc.text};
        box-shadow: 0 1px 3px rgba(31, 44, 61, 0.12);
      }
    }
  }

  .editor-footer {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 12px 0 16px;

    .anticon,
    svg {
      margin-right: 6px;
    }
  }

  .invitation-tab {
    padding: 6px 0;
  }

  .invitation-hint {
    color: ${rc.textMuted};
    font-size: 13.5px;
    margin: 0 0 14px;
  }

  .invitation-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .placeholders-block {
    margin: 0;
  }

  .placeholders-label {
    color: ${colors.grey};
    font-size: 12.5px;
    display: block;
    margin-bottom: 6px;
  }

  .placeholder-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .placeholder-tag {
    margin: 0;
    font-family: monospace;
    cursor: pointer;
  }

  .preview-row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 12px 14px;
    border: 1px solid ${rc.line};
    border-radius: 12px;
    background: #fff;
    margin-bottom: 10px;
    cursor: pointer;
    font-family: inherit;

    &:hover {
      border-color: ${colors.green};
    }
  }

  .preview-icon {
    color: ${rc.textMuted};
  }

  .preview-label {
    flex: 1;
    text-align: left;
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
  }

  .preview-open {
    color: ${colors.green};
    font-size: 12px;
  }

  .flow-step {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 12px;
  }

  .flow-number {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: ${colors.blueExtraLight};
    color: ${rc.text};
    font-size: 12px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  .flow-text {
    font-size: 13.5px;
    line-height: 1.5;
    color: ${rc.text};
  }

  .flow-note {
    margin-top: 6px;
    background: ${colors.greenExtraLight};
    border-radius: 10px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.5;
    color: ${rc.text};

    .anticon,
    svg {
      color: ${colors.green};
      margin-right: 6px;
    }
  }
`;

export default TrialSettingsPageStyled;
