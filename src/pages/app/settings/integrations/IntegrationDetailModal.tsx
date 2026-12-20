import {
  Alert,
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Spin,
  Switch,
  Tooltip,
  Typography,
  message,
} from 'antd';
import { useForm } from 'antd/es/form/Form';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import AppContext from '@/pages/app/context';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styled from 'styled-components';
import {
  InstallResponse,
  LightspeedMailDepartmentAddresses,
  connectOutsourceAgency,
  disconnectOutsourceAgency,
  getClyoMailAddresses,
  getClyoMailLastReceived,
  getLightspeedMailAddresses,
  getLightspeedMailLastReceived,
  listOutsourceAgencies,
  updateFeature,
} from './api';
import ZenchefServicesProposal from '../insights/zenchef-analytics/components/ZenchefServicesProposal';
import ZenchefSetupChecklist from '../insights/zenchef-analytics/components/ZenchefSetupChecklist';
import { EasyOnlineStatus } from './easy-online/api';
import EasyOnlineStatusCard from './easy-online/EasyOnlineStatusCard';
import { isEasyOnlineSlug } from './easy-online/installed';
import { PartnerActivationStatus } from './partner-activation/api';
import { isPartnerActivationSlug, partnerActivationTextKeys } from './partner-activation/installed';
import PartnerActivationStatusCard from './partner-activation/PartnerActivationStatusCard';
import DimonaProcedureLinks from './dimona/DimonaProcedureLinks';
import { DIMONA_SLUG, dimonaSetupPending } from './dimona/procedure';
import { AccountingFeature, FeatureDependency, FeatureField, OutsourceAgency } from './types';
import { lockedFor } from './pack-lock';
import { isMovedToV4Feature } from '@/lib/v4OnlyFeatures';
import { openV4 } from '@/components/v4-announcement/v4-audience';
import IntegrationMark from './IntegrationMark';

const { Paragraph } = Typography;

/** Marketplace slug of the "Lightspeed (export par email)" feature. */
const LIGHTSPEED_MAIL_SLUG = 'lightspeed-mail';
const CLYO_MAIL_SLUG = 'clyo-mail';

/** Marketplace slug of the "Outsource" (partner agencies) feature. */
const OUTSOURCE_SLUG = 'outsource';

/** Marketplace slug of the Zenchef (reservations) feature. */
const ZENCHEF_SLUG = 'zenchef';
// Where a restaurant finds its Zenchef restaurant id, once Shyfter is activated in the Zenchef marketplace
const ZENCHEF_PARTNERS_URL = 'https://app.zenchef.com/zw#/parameters/partners';

type ModalPage =
  | 'content'
  | 'confirm-paid'
  | 'credentials'
  | 'settings'
  | 'success'
  | 'uninstalled'
  | 'lightspeed-mail'
  | 'outsource';

/**
 * Connected view for the Outsource integration: lists the partner agencies the
 * department can work with and lets the client connect / disconnect each one.
 */
const OutsourceAgenciesPanel: React.FC<{ departmentId: string; accent: string }> = ({ departmentId, accent }) => {
  const { t } = useTranslation();
  const [agencies, setAgencies] = useState<OutsourceAgency[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [connecting, setConnecting] = useState<OutsourceAgency | null>(null);
  const [clientNumber, setClientNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listOutsourceAgencies(departmentId)
      .then((list) => {
        if (!cancelled) setAgencies(list);
      })
      .catch((e: any) => {
        message.error(e?.response?.data?.error || e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [departmentId]);

  const connectedCount = agencies.filter((a) => a.connected).length;

  const handleDisconnect = async (agency: OutsourceAgency) => {
    setPendingId(agency.id);
    try {
      const updated = await disconnectOutsourceAgency(departmentId, agency.id);
      setAgencies(updated);
    } catch (e: any) {
      message.error(e?.response?.data?.error || e.message);
    } finally {
      setPendingId(null);
    }
  };

  const openConnect = (agency: OutsourceAgency) => {
    setConnecting(agency);
    setClientNumber('');
  };

  const submitConnect = async () => {
    if (!connecting || !clientNumber.trim()) return;
    setSubmitting(true);
    try {
      const updated = await connectOutsourceAgency(departmentId, connecting.id, clientNumber.trim());
      setAgencies(updated);
      setConnecting(null);
      setClientNumber('');
    } catch (e: any) {
      message.error(e?.response?.data?.error || e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = agencies.filter((a) => a.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="outsource-panel">
      <h3 className="credentials-title">{t('SETTINGS.INTEGRATIONS.OUTSOURCE.CONNECTED_TITLE')}</h3>
      <p className="credentials-subtitle">{t('SETTINGS.INTEGRATIONS.OUTSOURCE.SUBTITLE')}</p>

      {loading ? (
        <div className="os-loading">
          <Spin />
        </div>
      ) : (
        <>
          <div className="os-count">{t('SETTINGS.INTEGRATIONS.OUTSOURCE.COUNT', { count: connectedCount })}</div>

          {agencies.length > 6 && (
            <Input
              allowClear
              className="os-search"
              placeholder={t('SETTINGS.INTEGRATIONS.OUTSOURCE.SEARCH')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}

          {filtered.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('SETTINGS.INTEGRATIONS.OUTSOURCE.EMPTY')} />
          ) : (
            <div className="os-list">
              {filtered.map((agency) => (
                <div key={agency.id} className="os-row">
                  <div className="os-agency">
                    {agency.logo ? (
                      <img src={agency.logo} alt={agency.name} />
                    ) : (
                      <span className="os-initials" style={{ color: accent, background: `${accent}12` }}>
                        {agency.name?.charAt(0)?.toUpperCase()}
                      </span>
                    )}
                    <span className="os-name">{agency.name}</span>
                    {agency.connected && (
                      <span className="os-badge" style={{ color: accent, background: `${accent}12` }}>
                        {t('SETTINGS.INTEGRATIONS.OUTSOURCE.CONNECTED_BADGE')}
                      </span>
                    )}
                  </div>
                  {agency.connected ? (
                    <Button
                      danger
                      className="os-btn"
                      loading={pendingId === agency.id}
                      onClick={() => handleDisconnect(agency)}
                    >
                      {t('SETTINGS.INTEGRATIONS.OUTSOURCE.DISCONNECT')}
                    </Button>
                  ) : (
                    <Button
                      type="primary"
                      className="os-btn"
                      style={{ background: accent, borderColor: accent }}
                      onClick={() => openConnect(agency)}
                    >
                      {t('SETTINGS.INTEGRATIONS.OUTSOURCE.CONNECT')}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        // antd 4.20: the prop is `visible` (`open` only exists from 4.23 and is silently ignored)
        visible={connecting !== null}
        zIndex={1010}
        title={t('SETTINGS.INTEGRATIONS.OUTSOURCE.CONNECT_TITLE', { name: connecting?.name || '' })}
        okText={t('SETTINGS.INTEGRATIONS.OUTSOURCE.CONNECT')}
        cancelText={t('SETTINGS.INTEGRATIONS.CANCEL', 'Annuler')}
        onOk={submitConnect}
        okButtonProps={{
          loading: submitting,
          disabled: !clientNumber.trim(),
          style: { background: accent, borderColor: accent },
        }}
        onCancel={() => {
          setConnecting(null);
          setClientNumber('');
        }}
        destroyOnClose
      >
        <p style={{ marginBottom: 8 }}>{t('SETTINGS.INTEGRATIONS.OUTSOURCE.CLIENT_NUMBER_HELP')}</p>
        <Input
          autoFocus
          placeholder={t('SETTINGS.INTEGRATIONS.OUTSOURCE.CLIENT_NUMBER_PLACEHOLDER')}
          value={clientNumber}
          onChange={(e) => setClientNumber(e.target.value)}
          onPressEnter={submitConnect}
        />
      </Modal>
    </div>
  );
};

interface Props {
  className?: string;
  feature: AccountingFeature | null;
  installed: boolean;
  installedData?: Record<string, any> | null;
  /** A secretariat tile's link with the account (v4); null for every other tile. */
  easyOnlineStatus?: EasyOnlineStatus | null;
  /** A tile its partner activates (UCM): where its automatic sending stands. */
  partnerActivationStatus?: PartnerActivationStatus | null;
  departmentId?: string;
  accent: string;
  bgLight: string;
  onClose: () => void;
  onInstall: (feature: AccountingFeature, data?: Record<string, unknown>) => Promise<InstallResponse>;
  onUpdate: (feature: AccountingFeature, data?: Record<string, unknown>) => Promise<void>;
  onUninstall: (feature: AccountingFeature) => Promise<void>;
  onLoadUpdateFields: (feature: AccountingFeature) => Promise<AccountingFeature | undefined>;
  onOpenFeatureById?: (id: number) => void;
  onRequestUpgrade?: (contextTitle: string) => void;
  isTraining?: boolean;
  /** The payroll tile already installed, when this one is a payroll tile too: one at a time. */
  installedPayroll?: AccountingFeature | null;
}

const IntegrationDetailModal: React.FC<Props> = ({
  className,
  feature,
  installed,
  departmentId,
  accent,
  bgLight,
  onClose,
  onInstall,
  onUpdate,
  onUninstall,
  onLoadUpdateFields,
  onOpenFeatureById,
  onRequestUpgrade,
  isTraining,
  installedData,
  easyOnlineStatus,
  partnerActivationStatus,
  installedPayroll,
}) => {
  const { t } = useTranslation();
  const {
    state: { featuresContext },
  } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<ModalPage>('content');
  const [form] = useForm();
  const [settingsForm] = useForm();
  const [consent, setConsent] = useState('');
  const [updateFields, setUpdateFields] = useState<FeatureField[] | null>(null);
  const [flowMode, setFlowMode] = useState<'install' | 'configure' | null>(null);
  const [optionsSyncing, setOptionsSyncing] = useState(false);
  const [lsAddresses, setLsAddresses] = useState<LightspeedMailDepartmentAddresses[] | null>(null);
  const [lsSyncEmailEnabled, setLsSyncEmailEnabled] = useState<boolean | null>(null);
  const [lsSaving, setLsSaving] = useState(false);
  const [lsLastReceived, setLsLastReceived] = useState<string | null>(null);

  useEffect(() => {
    if (feature) {
      // Installed Outsource opens straight on the connected agency picker.
      setPage(installed && feature.name === OUTSOURCE_SLUG ? 'outsource' : 'content');
      form.resetFields();
      settingsForm.resetFields();
      setConsent('');
      setUpdateFields(null);
      setFlowMode(null);
      setLsAddresses(null);
      setLsSyncEmailEnabled(null);
      setLsLastReceived(null);
      if (installed && installedData) {
        form.setFieldsValue({ credentials: installedData });
      }
    }
  }, [feature?.id]);

  // Some step-2 select options (e.g. Restomax "points de vente") are populated
  // asynchronously after install/configure. While they are still empty, poll the
  // update fields in the background so the dropdown fills in on its own.
  useEffect(() => {
    if (page !== 'settings' || !feature) {
      setOptionsSyncing(false);
      return;
    }
    const step2 = (updateFields ?? []).filter((f) => f.step === 2);
    const hasEmptySelect = step2.some((f) => f.type === 'select' && (!f.options || f.options.length === 0));
    if (!hasEmptySelect) {
      setOptionsSyncing(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    setOptionsSyncing(true);

    const poll = async () => {
      if (cancelled) return;
      attempts += 1;
      try {
        const refreshed = await onLoadUpdateFields(feature);
        const fields = refreshed?.fields ?? null;
        if (!cancelled && fields) {
          setUpdateFields(fields);
          const stillEmpty = fields
            .filter((f) => f.step === 2)
            .some((f) => f.type === 'select' && (!f.options || f.options.length === 0));
          if (!stillEmpty) {
            setOptionsSyncing(false);
            return;
          }
        }
      } catch {
        // transient — keep retrying within the bound
      }
      if (!cancelled && attempts < 20) {
        timer = setTimeout(poll, 2000);
      } else if (!cancelled) {
        setOptionsSyncing(false);
      }
    };

    timer = setTimeout(poll, 2000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, feature?.id]);

  if (!feature) return null;

  const deps = feature.dependencies ?? [];
  const missingRequiredDeps = deps.filter((d) => d.required && !d.installed);
  const suggestedDeps = deps.filter((d) => !d.required && !d.installed);
  const packAvailability = feature.pack_availability ?? null;
  // the current API moved to the v4: told and linked there, never installed from here
  const movedToV4 = isMovedToV4Feature(feature.name);
  const lockedByPack = !movedToV4 && lockedFor(feature, featuresContext?.newPricing === true);
  const includedInPack = packAvailability?.included_in_pack ?? false;
  const requiredFromPack = packAvailability?.available_in_packs?.[0] ?? null;

  const openDependency = (dep: FeatureDependency) => {
    if (dep.locked_by_pack) {
      onRequestUpgrade?.(dep.title);
    } else {
      onOpenFeatureById?.(dep.id);
    }
  };

  const credentialsFields = (updateFields ?? feature.fields ?? []).filter((f) => f.step !== 2);
  const settingsFields = (updateFields ?? []).filter((f) => f.step === 2);

  const isLightspeedMail = feature.name === LIGHTSPEED_MAIL_SLUG;
  const isClyoMail = feature.name === CLYO_MAIL_SLUG;
  // Both tills mail their report to an address of ours: one configuration page, each its own wording.
  const isPosMail = isLightspeedMail || isClyoMail;
  const posMailCopy = `SETTINGS.INTEGRATIONS.${isClyoMail ? 'CLYO_MAIL' : 'LIGHTSPEED_MAIL'}`;
  const isOutsource = feature.name === OUTSOURCE_SLUG;
  // A secretariat tile is installed at once but only works once the secretariat links the account.
  const isEasyOnline = isEasyOnlineSlug(feature.name);
  const awaitingSecretariat = installed && easyOnlineStatus?.state === 'awaitingActivation';
  // UCM: installed and usable by hand at once, its automatic sending waits on UCM
  const isPartnerActivation = isPartnerActivationSlug(feature.name);
  const awaitingPartner = installed && isPartnerActivation && partnerActivationStatus?.state === 'awaitingActivation';
  // the end of an install: usable at once, the automatic transfer still to validate (unless UCM already holds the access)
  const partnerInstallPending =
    isPartnerActivation && flowMode === 'install' && partnerActivationStatus?.state !== 'active';
  // Dimona installed without its ONSS connection: waiting on the customer, the procedure sent by email
  const awaitingDimona = !isTraining && dimonaSetupPending(feature, installed);
  // the feature as read before the install says whether the account still has to connect
  const dimonaInstalledToConnect =
    !isTraining && flowMode === 'install' && feature.name === DIMONA_SLUG && feature.setup_pending === true;

  // Live value from the backend first, else what the install saved for the field
  // (customer feature data, e.g. the Zenchef restaurant id): reopening the form
  // must not ask again for what is already configured.
  const buildDefaultsFor = (fields: FeatureField[]) => {
    const out: Record<string, unknown> = {};
    fields.forEach((f) => {
      const saved = installedData?.[f.name];
      if (f.current_value !== undefined && f.current_value !== null) {
        out[f.name] = f.current_value;
      } else if (saved !== undefined && saved !== null) {
        out[f.name] = saved;
      }
    });
    return out;
  };

  const goToSettingsStep = async () => {
    const refreshed = await onLoadUpdateFields(feature);
    const fields = refreshed?.fields ?? null;
    setUpdateFields(fields);
    const step2 = (fields ?? []).filter((f) => f.step === 2);
    if (step2.length === 0) {
      return false;
    }
    settingsForm.resetFields();
    settingsForm.setFieldsValue({ settings: buildDefaultsFor(step2) });
    setPage('settings');
    return true;
  };

  const getPriceLabel = () => {
    if (feature.price === 0 || feature.price_type === 'free') return t('SETTINGS.INTEGRATIONS.FREE');
    const euros = (feature.price / 100).toFixed(0);
    if (feature.price_type === 'onetime') return `${euros}\u20AC`;
    return `${euros}\u20AC/${t(`SETTINGS.INTEGRATIONS.PRICE_TYPES.${feature.price_type.toUpperCase()}`)}`;
  };

  const actionLabel = isTraining
    ? t('SETTINGS.INTEGRATIONS.DETAIL.PURCHASE')
    : feature.installation_type === 'oauth'
    ? t('SETTINGS.INTEGRATIONS.DETAIL.CONNECT')
    : t('SETTINGS.INTEGRATIONS.DETAIL.INSTALL');

  // A feature of the customer's pack is not billed on its own, installed or not
  const isPaid = feature.price > 0 && !includedInPack;
  const confirmWord = t('GLOBAL.CONFIRM').toUpperCase();

  // one payroll integration at a time: the installed one is uninstalled first, on purpose
  const blockedByPayroll = !installed && !isTraining && !!installedPayroll;

  const handleInstallClick = () => {
    if (movedToV4 || lockedByPack || missingRequiredDeps.length > 0 || blockedByPayroll) return;
    // Paid features: show confirmation first
    if (isPaid) {
      setConsent('');
      setPage('confirm-paid');
      return;
    }
    proceedToInstall();
  };

  const proceedToInstall = async () => {
    setFlowMode('install');
    if (feature.installation_type === 'credentials' && feature.fields && feature.fields.length > 0) {
      setPage('credentials');
      return;
    }
    doInstall();
  };

  // Install / update errors the customer can fix come with a code (Zenchef refusing
  // access, Zenchef down...): explain them in a popup, other errors stay a toast.
  const showSetupError = (e: any, fallback: string) => {
    const data = e?.response?.data;
    const code: string | undefined = data?.code;
    if (!code || !code.startsWith('zenchef_')) {
      message.error(data?.error || e?.message || fallback);
      return;
    }

    if (code === 'zenchef_access_refused') {
      Modal.error({
        title: t('ZENCHEF.INSTALL_ERROR.ACCESS_REFUSED.TITLE'),
        content: (
          <div>
            <p>
              {t('ZENCHEF.INSTALL_ERROR.ACCESS_REFUSED.INTRO', { restaurantId: data?.context?.restaurant_id ?? '' })}
            </p>
            <p>{t('ZENCHEF.INSTALL_ERROR.ACCESS_REFUSED.CHECK')}</p>
            <ol style={{ paddingLeft: 18, marginBottom: 8 }}>
              <li>{t('ZENCHEF.INSTALL_ERROR.ACCESS_REFUSED.STEP_1')}</li>
              <li>{t('ZENCHEF.INSTALL_ERROR.ACCESS_REFUSED.STEP_2')}</li>
            </ol>
            <a href={ZENCHEF_PARTNERS_URL} target="_blank" rel="noopener noreferrer">
              {t('ZENCHEF.INSTALL_GUIDE.OPEN_ZENCHEF')}
            </a>
          </div>
        ),
      });
      return;
    }

    const known: Record<string, string> = {
      zenchef_unreachable: 'UNREACHABLE',
      zenchef_unavailable: 'UNAVAILABLE',
    };
    Modal.error({
      title: known[code] ? t(`ZENCHEF.INSTALL_ERROR.${known[code]}.TITLE`) : t('ZENCHEF.INSTALL_ERROR.TITLE'),
      content: known[code] ? t(`ZENCHEF.INSTALL_ERROR.${known[code]}.BODY`) : data?.error || fallback,
    });
  };

  const doInstall = async (credentials?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const response = await onInstall(feature, credentials ? { credentials } : undefined);
      if (response.redirectUrl) {
        window.location.href = response.redirectUrl;
        return;
      }
      const hasStep2 = await goToSettingsStep();
      if (!hasStep2) {
        // Outsource: land on the agency picker so the user can immediately connect agencies.
        setPage(isOutsource ? 'outsource' : 'success');
      }
    } catch (e: any) {
      showSetupError(e, 'Installation failed');
    } finally {
      setLoading(false);
    }
  };

  const openConfigure = async () => {
    setLoading(true);
    setFlowMode('configure');
    try {
      const refreshed = await onLoadUpdateFields(feature);
      const fields = refreshed?.fields ?? null;
      setUpdateFields(fields);
      const step1 = (fields ?? []).filter((f) => f.step !== 2);
      const step2 = (fields ?? []).filter((f) => f.step === 2);

      // No editable credentials in update context (e.g. Restomax): go straight to
      // the settings step instead of showing an empty credentials page.
      if (step1.length === 0 && step2.length > 0) {
        settingsForm.resetFields();
        settingsForm.setFieldsValue({ settings: buildDefaultsFor(step2) });
        setPage('settings');
        return;
      }

      form.resetFields();
      form.setFieldsValue({ credentials: buildDefaultsFor(step1) });
      setPage('credentials');
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.message || 'Failed to load fields';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Show inbound addresses and reception status; for Lightspeed, the account-wide confirmation email setting too.
  const openPosMailConfig = async () => {
    setLsSyncEmailEnabled(null);
    setPage('lightspeed-mail');
    setLoading(true);
    try {
      if (isClyoMail) {
        // Clyo sends no confirmation email: no setting to show.
        const [addresses, lastReceived] = await Promise.all([
          getClyoMailAddresses(),
          getClyoMailLastReceived().catch(() => null),
        ]);
        setLsAddresses(addresses);
        setLsLastReceived(lastReceived);
        return;
      }
      const [addresses, lastReceived] = await Promise.all([
        getLightspeedMailAddresses(),
        getLightspeedMailLastReceived().catch(() => null),
      ]);
      setLsAddresses(addresses.addresses_by_department ?? []);
      setLsSyncEmailEnabled(addresses.sync_email_enabled ?? true);
      setLsLastReceived(lastReceived);
    } catch (e: any) {
      const msg = e?.response?.error || e?.message || t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.LOAD_ERROR');
      message.error(msg);
      setLsAddresses([]);
    } finally {
      setLoading(false);
    }
  };

  const saveLightspeedSyncEmail = async (enabled: boolean) => {
    if (!departmentId || !feature) return;
    setLsSaving(true);
    try {
      await updateFeature(departmentId, feature.id, { sync_email_enabled: enabled });
      setLsSyncEmailEnabled(enabled);
    } catch (e) {
      message.error(t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.SAVE_ERROR'));
    } finally {
      setLsSaving(false);
    }
  };

  const handleCredentialsSubmit = async (values: any) => {
    const isConfigure = flowMode === 'configure';
    setLoading(true);
    try {
      if (isConfigure) {
        await onUpdate(feature, { credentials: values.credentials });
      } else {
        const response = await onInstall(feature, { credentials: values.credentials });
        if (response.redirectUrl) {
          window.location.href = response.redirectUrl;
          return;
        }
      }
      const hasStep2 = await goToSettingsStep();
      if (!hasStep2) {
        if (isConfigure) {
          message.success(t('SETTINGS.INTEGRATIONS.DETAIL.UPDATE_SUCCESS'));
          setPage('content');
        } else {
          setPage('success');
        }
      }
    } catch (e: any) {
      showSetupError(e, isConfigure ? 'Update failed' : 'Installation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsSubmit = async (values: any) => {
    const isConfigure = flowMode === 'configure';
    setLoading(true);
    try {
      await onUpdate(feature, { settings: values.settings });
      if (isConfigure) {
        message.success(t('SETTINGS.INTEGRATIONS.DETAIL.UPDATE_SUCCESS'));
        setPage('content');
      } else {
        setPage('success');
      }
    } catch (e: any) {
      showSetupError(e, 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUninstall = () => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('SETTINGS.INTEGRATIONS.DETAIL.CONFIRM_UNINSTALL_TITLE', { name: feature.title }),
      icon: null,
      content: t('SETTINGS.INTEGRATIONS.DETAIL.CONFIRM_UNINSTALL_CONTENT', { name: feature.title }),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('SETTINGS.INTEGRATIONS.DETAIL.UNINSTALL'),
      okType: 'danger',
      width: 480,
      onOk: async () => {
        setLoading(true);
        try {
          await onUninstall(feature);
          setPage('uninstalled');
        } catch (e: any) {
          const msg = e?.response?.data?.error || e?.message || 'Uninstallation failed';
          message.error(msg);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleClose = () => {
    onClose();
  };

  const renderFieldInput = (field: FeatureField) => {
    switch (field.type) {
      case 'password':
        return <Input.Password placeholder={field.placeholder || undefined} />;
      case 'select': {
        const syncing = optionsSyncing && (!field.options || field.options.length === 0);
        return (
          <Select
            placeholder={syncing ? t('SETTINGS.INTEGRATIONS.DETAIL.SYNCING_OPTIONS') : field.placeholder || undefined}
            mode={field.multiple ? 'multiple' : undefined}
            allowClear
            showSearch
            loading={syncing}
            notFoundContent={
              syncing ? (
                <div style={{ textAlign: 'center', padding: '12px 0' }}>
                  <Spin size="small" />
                </div>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('GLOBAL.NO_DATA')} />
              )
            }
            filterOption={(input, option) =>
              ((option?.children as unknown) as string)?.toLowerCase().includes(input.toLowerCase())
            }
          >
            {field.options?.map((opt) => (
              <Select.Option key={opt.key} value={opt.key}>
                {opt.label}
              </Select.Option>
            ))}
          </Select>
        );
      }
      case 'checkbox':
        return <Switch />;
      case 'int':
        return (
          <InputNumber style={{ width: '100%' }} placeholder={field.placeholder || undefined} precision={0} min={0} />
        );
      case 'float':
        return (
          <InputNumber
            style={{ width: '100%' }}
            placeholder={field.placeholder || undefined}
            precision={2}
            step={0.01}
            min={0}
          />
        );
      case 'date':
        return <DatePicker style={{ width: '100%' }} placeholder={field.placeholder || undefined} />;
      default:
        return <Input placeholder={field.placeholder || undefined} />;
    }
  };

  return (
    <Modal
      width={960}
      className={className}
      visible={feature !== null}
      footer={null}
      onCancel={handleClose}
      destroyOnClose
      centered
    >
      {/* ─── HEADER ─── */}
      <div className="modal-header" style={{ background: `linear-gradient(135deg, ${bgLight} 0%, ${accent}08 100%)` }}>
        <IntegrationMark className="header-mark" feature={feature} size={76} bgLight="#fff" accent={accent} />
        <div className="header-info">
          <div className="header-top-row">
            <h2>{feature.title}</h2>
            {feature.preferred_partner && (
              <span className="preferred-badge" style={{ background: accent }}>
                {t('SETTINGS.INTEGRATIONS.PREFERRED_PARTNER')}
              </span>
            )}
          </div>
          <p className="header-desc">{feature.description}</p>
          <span className="header-company">
            {t('SETTINGS.INTEGRATIONS.DETAIL.BY')} {feature.company}
          </span>
        </div>
      </div>

      {/* ─── CONTENT PAGE ─── */}
      {page === 'content' && (
        <>
          {feature.category === 'pay' && (
            <div className="modal-alert-wrapper">
              {blockedByPayroll && installedPayroll ? (
                <Alert
                  type="error"
                  showIcon
                  message={t('SETTINGS.INTEGRATIONS.DETAIL.PAYROLL_INSTALLED_ALERT', { name: installedPayroll.title })}
                  action={
                    onOpenFeatureById && (
                      <Button size="small" onClick={() => onOpenFeatureById(installedPayroll.id)}>
                        {t('SETTINGS.INTEGRATIONS.DETAIL.OPEN_INSTALLED_PAYROLL', { name: installedPayroll.title })}
                      </Button>
                    )
                  }
                />
              ) : (
                <Alert type="warning" showIcon message={t('SETTINGS.INTEGRATIONS.DETAIL.PAYROLL_ALERT')} />
              )}
            </div>
          )}

          <div className="modal-body-layout">
            <div className="body-left">
              {isEasyOnline && installed && easyOnlineStatus && (
                <div className="section">
                  <EasyOnlineStatusCard status={easyOnlineStatus} />
                </div>
              )}
              {isPartnerActivation && installed && partnerActivationStatus && (
                <div className="section">
                  <PartnerActivationStatusCard name={feature.title} slug={feature.name} status={partnerActivationStatus} />
                </div>
              )}
              <div className="section">
                <h4 className="section-title">{t('SETTINGS.INTEGRATIONS.DETAIL.ABOUT')}</h4>
                <div className="body-description body-description-md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {feature.full_description || feature.description || ''}
                  </ReactMarkdown>
                </div>
              </div>

              {feature.video && (
                <div className="section">
                  <div className="video-wrapper">
                    <iframe
                      title={feature.title}
                      src={feature.video}
                      allow="accelerometer; gyroscope; encrypted-media; picture-in-picture;"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {feature.images && feature.images.length > 0 && (
                <div className="section">
                  <div className={`images-gallery ${feature.images.length === 1 ? 'single' : ''}`}>
                    {feature.images.map((img, i) => (
                      <div key={i} className="image-wrapper">
                        <img src={img} alt={`${feature.title} ${i + 1}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="section">
                <div className="info-pills">
                  <div className="info-pill">
                    <div className="pill-icon" style={{ background: `${accent}10`, color: accent }}>
                      {feature.installation_type === 'oauth' && <i className="icon-link" />}
                      {feature.installation_type === 'credentials' && <i className="icon-lock" />}
                      {feature.installation_type === null && <i className="icon-ok" />}
                    </div>
                    <div>
                      <span className="pill-label">
                        {isTraining
                          ? t('SETTINGS.INTEGRATIONS.DETAIL.FORMAT')
                          : t('SETTINGS.INTEGRATIONS.DETAIL.INSTALL_METHOD')}
                      </span>
                      <span className="pill-value">
                        {isTraining
                          ? t('SETTINGS.INTEGRATIONS.DETAIL.VIDEO_CALL')
                          : t(
                              `SETTINGS.INTEGRATIONS.INSTALL_TYPES.${(
                                feature.installation_type || 'ONE_CLICK'
                              ).toUpperCase()}`,
                            )}
                      </span>
                    </div>
                  </div>
                  <div className="info-pill">
                    <div className="pill-icon" style={{ background: `${accent}10`, color: accent }}>
                      <i className="icon-globe" />
                    </div>
                    <div>
                      <span className="pill-label">{t('SETTINGS.INTEGRATIONS.DETAIL.AVAILABILITY')}</span>
                      <span className="pill-value">
                        {feature.countries.includes('ALL')
                          ? t('SETTINGS.INTEGRATIONS.DETAIL.ALL_COUNTRIES')
                          : feature.countries.join(', ')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="body-sidebar">
              {!isTraining && installed && awaitingSecretariat && (
                <Tooltip title={t('EASY_ONLINE.PENDING_TOOLTIP')}>
                  <div className="sidebar-status pending">
                    <i className="icon-clock" />
                    <span>{t('EASY_ONLINE.PENDING_BADGE')}</span>
                  </div>
                </Tooltip>
              )}
              {!isTraining && awaitingPartner && (
                <Tooltip title={t(partnerActivationTextKeys(feature.name).pendingTooltip, { name: feature.title })}>
                  <div className="sidebar-status pending">
                    <i className="icon-clock" />
                    <span>{t('EASY_ONLINE.PENDING_BADGE')}</span>
                  </div>
                </Tooltip>
              )}
              {awaitingDimona && (
                <Tooltip title={t('DIMONA_PROCEDURE.PENDING_TOOLTIP')}>
                  <div className="sidebar-status pending">
                    <i className="icon-clock" />
                    <span>{t('DIMONA_PROCEDURE.PENDING_BADGE')}</span>
                  </div>
                </Tooltip>
              )}
              {!isTraining && installed && !awaitingSecretariat && !awaitingPartner && !awaitingDimona && (
                <div className="sidebar-status" style={{ background: `${accent}08`, borderColor: `${accent}25` }}>
                  <span className="status-dot" style={{ background: accent }} />
                  <span style={{ color: accent, fontWeight: 600, fontSize: 14 }}>
                    {t('SETTINGS.INTEGRATIONS.INSTALLED')}
                  </span>
                </div>
              )}

              {!(!installed && lockedByPack) && (
                <div className="sidebar-price-block">
                  {includedInPack ? (
                    <span className="price-amount price-free">
                      {t('SETTINGS.INTEGRATIONS.DETAIL.INCLUDED_IN_PACK')}
                    </span>
                  ) : (
                    <>
                      <span className="price-amount">{getPriceLabel()}</span>
                      {feature.price > 0 && feature.price_type !== 'onetime' && (
                        <span className="price-sub">{t('SETTINGS.INTEGRATIONS.DETAIL.BILLED_MONTHLY')}</span>
                      )}
                      {feature.price > 0 && feature.price_type === 'onetime' && (
                        <span className="price-sub">{t('SETTINGS.INTEGRATIONS.DETAIL.ONE_TIME_PAYMENT')}</span>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="sidebar-actions">
                {movedToV4 && (
                  <div className="pack-lock-block">
                    <div className="pack-lock-icon" style={{ background: `${accent}12`, color: accent }}>
                      <i className="icon-rocket" />
                    </div>
                    <h4 className="pack-lock-title">{t('SETTINGS.INTEGRATIONS.DETAIL.MOVED_TO_V4_TITLE')}</h4>
                    <p className="pack-lock-desc">{t('SETTINGS.INTEGRATIONS.DETAIL.MOVED_TO_V4_DESC')}</p>
                    <Button
                      size="large"
                      type="primary"
                      block
                      className="action-btn primary-action pack-lock-btn"
                      style={{ background: accent, borderColor: accent }}
                      onClick={openV4}
                    >
                      {t('SETTINGS.INTEGRATIONS.DETAIL.MOVED_TO_V4_CTA')}
                    </Button>
                  </div>
                )}

                {!installed && lockedByPack && (
                  <div className="pack-lock-block">
                    <div className="pack-lock-icon" style={{ background: `${accent}12`, color: accent }}>
                      <i className="icon-lock" />
                    </div>
                    <h4 className="pack-lock-title">{t('SETTINGS.INTEGRATIONS.DETAIL.LOCKED_BY_PACK_TITLE')}</h4>
                    {requiredFromPack && (
                      <p className="pack-lock-desc">
                        {t('SETTINGS.INTEGRATIONS.DETAIL.AVAILABLE_FROM_PACK', { pack: requiredFromPack.title })}
                      </p>
                    )}
                    <Button
                      size="large"
                      type="primary"
                      block
                      className="action-btn primary-action pack-lock-btn"
                      style={{ background: accent, borderColor: accent }}
                      onClick={() => onRequestUpgrade?.(feature.title)}
                    >
                      {t('SETTINGS.INTEGRATIONS.DETAIL.UPGRADE_CTA')}
                    </Button>
                  </div>
                )}

                {!installed && !movedToV4 && !lockedByPack && missingRequiredDeps.length > 0 && (
                  <div className="requires-block">
                    <span className="requires-title">{t('SETTINGS.INTEGRATIONS.DETAIL.REQUIRES_TITLE')}</span>
                    <div className="dep-chips">
                      {missingRequiredDeps.map((dep) => (
                        <button key={dep.id} type="button" className="dep-chip" onClick={() => openDependency(dep)}>
                          {dep.logo ? (
                            <img src={dep.logo} alt={dep.title} />
                          ) : (
                            <span className="chip-letter" style={{ color: accent }}>
                              {dep.title?.charAt(0)?.toUpperCase()}
                            </span>
                          )}
                          <span className="chip-title">{dep.title}</span>
                          <i className={dep.locked_by_pack ? 'icon-lock' : 'icon-angle-right'} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!installed && !movedToV4 && !lockedByPack && missingRequiredDeps.length === 0 && (
                  <Button
                    size="large"
                    type="primary"
                    block
                    className="action-btn primary-action"
                    style={{ background: accent, borderColor: accent }}
                    loading={loading}
                    disabled={blockedByPayroll}
                    onClick={handleInstallClick}
                  >
                    {actionLabel}
                  </Button>
                )}

                {!isTraining && installed && feature.installation_type === 'credentials' && (
                  <Button
                    size="large"
                    block
                    className="action-btn"
                    style={{ borderColor: accent, color: accent }}
                    loading={loading}
                    onClick={openConfigure}
                  >
                    {t('SETTINGS.INTEGRATIONS.CONFIGURE')}
                  </Button>
                )}

                {!isTraining && installed && isPosMail && (
                  <Button
                    size="large"
                    block
                    className="action-btn"
                    style={{ borderColor: accent, color: accent }}
                    onClick={openPosMailConfig}
                  >
                    {t('SETTINGS.INTEGRATIONS.CONFIGURE')}
                  </Button>
                )}

                {!isTraining && installed && (
                  <Button size="large" block danger className="action-btn" loading={loading} onClick={handleUninstall}>
                    {t('SETTINGS.INTEGRATIONS.DETAIL.UNINSTALL')}
                  </Button>
                )}
              </div>

              {(feature.legal_url || feature.privacy_url) && (
                <div className="sidebar-legals">
                  {feature.legal_url && (
                    <a href={feature.legal_url} target="_blank" rel="noopener noreferrer">
                      {t('SETTINGS.INTEGRATIONS.DETAIL.TERMS')}
                    </a>
                  )}
                  {feature.privacy_url && (
                    <a href={feature.privacy_url} target="_blank" rel="noopener noreferrer">
                      {t('SETTINGS.INTEGRATIONS.DETAIL.PRIVACY')}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ─── PAID CONFIRMATION PAGE ─── */}
      {page === 'confirm-paid' && (
        <div className="confirm-paid-page">
          <div className="confirm-paid-header" style={{ background: accent }}>
            <h4>{t('SETTINGS.INTEGRATIONS.DETAIL.PAID_TITLE')}</h4>
          </div>
          <div className="confirm-paid-body">
            <p
              dangerouslySetInnerHTML={{
                __html: t(
                  isTraining
                    ? 'SETTINGS.INTEGRATIONS.DETAIL.PAID_CONTENT_ONETIME'
                    : 'SETTINGS.INTEGRATIONS.DETAIL.PAID_CONTENT',
                  { price: (feature.price / 100).toFixed(0), word: confirmWord },
                ),
              }}
            />
            <Input
              value={consent}
              size="large"
              className="confirm-input"
              placeholder={confirmWord}
              onChange={(e) => setConsent(e.target.value)}
            />
            <div className="confirm-paid-actions">
              <Button size="large" danger type="primary" onClick={() => setPage('content')}>
                {t('GLOBAL.CANCEL')}
              </Button>
              <Button
                size="large"
                type="primary"
                style={{ background: accent, borderColor: accent }}
                disabled={consent !== confirmWord}
                loading={loading}
                onClick={proceedToInstall}
              >
                {t('GLOBAL.ACTIVATE')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── CREDENTIALS PAGE (STEP 1) ─── */}
      {page === 'credentials' && credentialsFields.length > 0 && (
        <div className="credentials-page">
          <Button type="text" className="back-btn" onClick={() => setPage('content')}>
            <i className="icon-angle-left" /> {t('GLOBAL.BACK')}
          </Button>
          <h3 className="credentials-title">
            {installed
              ? t('SETTINGS.INTEGRATIONS.DETAIL.CONFIGURE_TITLE', { name: feature.title })
              : t('SETTINGS.INTEGRATIONS.DETAIL.CREDENTIALS_TITLE', { name: feature.title })}
          </h3>
          <p className="credentials-subtitle">{t('SETTINGS.INTEGRATIONS.DETAIL.CREDENTIALS_SUBTITLE')}</p>
          {feature.name === DIMONA_SLUG && <DimonaProcedureLinks accent={accent} />}
          {feature.name === ZENCHEF_SLUG && !installed && (
            <Alert
              className="install-guide"
              type="info"
              showIcon
              message={t('ZENCHEF.INSTALL_GUIDE.TITLE')}
              description={
                <ol>
                  <li>{t('ZENCHEF.INSTALL_GUIDE.STEP_1')}</li>
                  <li>
                    {t('ZENCHEF.INSTALL_GUIDE.STEP_2')}{' '}
                    <a href={ZENCHEF_PARTNERS_URL} target="_blank" rel="noopener noreferrer">
                      {t('ZENCHEF.INSTALL_GUIDE.OPEN_ZENCHEF')}
                    </a>
                  </li>
                  <li>{t('ZENCHEF.INSTALL_GUIDE.STEP_3')}</li>
                </ol>
              }
            />
          )}

          <Form layout="vertical" size="large" form={form} onFinish={handleCredentialsSubmit}>
            {credentialsFields.map((field) => (
              <Form.Item
                key={field.name}
                name={['credentials', field.name]}
                label={t(field.label)}
                rules={
                  field.required
                    ? [
                        {
                          required: true,
                          message: `${t(field.label)} ${t('SETTINGS.INTEGRATIONS.DETAIL.IS_REQUIRED')}`,
                        },
                      ]
                    : []
                }
                valuePropName={field.type === 'checkbox' ? 'checked' : undefined}
                extra={field.description ? <span className="field-description">{field.description}</span> : undefined}
              >
                {renderFieldInput(field)}
              </Form.Item>
            ))}
            <div className="credentials-actions">
              <Button size="large" type="text" onClick={() => setPage('content')}>
                {t('GLOBAL.CANCEL')}
              </Button>
              <Button
                size="large"
                type="primary"
                htmlType="submit"
                loading={loading}
                style={{ background: accent, borderColor: accent }}
              >
                {t('SETTINGS.INTEGRATIONS.DETAIL.CONTINUE')}
              </Button>
            </div>
          </Form>
        </div>
      )}

      {/* ─── SETTINGS PAGE (STEP 2) ─── */}
      {page === 'settings' && settingsFields.length > 0 && (
        <div className="credentials-page">
          <h3 className="credentials-title">
            {t('SETTINGS.INTEGRATIONS.DETAIL.SETTINGS_TITLE', { name: feature.title })}
          </h3>
          <p className="credentials-subtitle">{t('SETTINGS.INTEGRATIONS.DETAIL.SETTINGS_SUBTITLE')}</p>

          <Form layout="vertical" size="large" form={settingsForm} onFinish={handleSettingsSubmit}>
            {settingsFields.map((field) => (
              <Form.Item
                key={field.name}
                name={['settings', field.name]}
                label={t(field.label)}
                rules={
                  field.required
                    ? [
                        {
                          required: true,
                          message: `${t(field.label)} ${t('SETTINGS.INTEGRATIONS.DETAIL.IS_REQUIRED')}`,
                        },
                      ]
                    : []
                }
                valuePropName={field.type === 'checkbox' ? 'checked' : undefined}
                extra={field.description ? <span className="field-description">{field.description}</span> : undefined}
              >
                {renderFieldInput(field)}
              </Form.Item>
            ))}
            <div className="credentials-actions">
              <Button size="large" type="text" onClick={() => setPage('content')}>
                {t('GLOBAL.CANCEL')}
              </Button>
              <Button
                size="large"
                type="primary"
                htmlType="submit"
                loading={loading}
                style={{ background: accent, borderColor: accent }}
              >
                {installed ? t('SETTINGS.INTEGRATIONS.DETAIL.SAVE') : t('GLOBAL.CONFIRM')}
              </Button>
            </div>
          </Form>
        </div>
      )}

      {/* ─── LIGHTSPEED (EMAIL EXPORT) CONFIG PAGE ─── */}
      {page === 'lightspeed-mail' && (
        <div className="credentials-page ls-config-page">
          <Button type="text" className="back-btn" onClick={() => setPage('content')}>
            <i className="icon-angle-left" /> {t('GLOBAL.BACK')}
          </Button>
          <h3 className="credentials-title">{t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.TITLE')}</h3>
          <p className="credentials-subtitle">{t(`${posMailCopy}.SUBTITLE`)}</p>

          <Alert
            type="info"
            showIcon
            className="ls-howto"
            message={t(`${posMailCopy}.HOWTO_TITLE`)}
            description={
              <ol className="ls-steps">
                <li>{t(`${posMailCopy}.STEP_1`)}</li>
                <li>{t(`${posMailCopy}.STEP_2`)}</li>
                <li>{t(`${posMailCopy}.STEP_3`)}</li>
              </ol>
            }
          />

          {!loading &&
            (lsLastReceived ? (
              <Alert
                type="success"
                showIcon
                className="ls-status"
                message={t(`${posMailCopy}.LAST_RECEIVED`, {
                  date: moment(lsLastReceived).format('DD/MM/YYYY HH:mm'),
                })}
              />
            ) : (
              <Alert type="warning" showIcon className="ls-status" message={t(`${posMailCopy}.NEVER_RECEIVED`)} />
            ))}

          {loading && (
            <div className="ls-loading">
              <Spin />
            </div>
          )}

          {!loading && lsSyncEmailEnabled !== null && (
            <div className="ls-status">
              <label htmlFor="lightspeed-sync-email">{t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.SYNC_EMAIL')}</label>{' '}
              <Switch
                id="lightspeed-sync-email"
                checked={lsSyncEmailEnabled}
                loading={lsSaving}
                disabled={!departmentId}
                onChange={saveLightspeedSyncEmail}
              />
              <Paragraph>{t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.SYNC_EMAIL_HELP')}</Paragraph>
            </div>
          )}

          {!loading && lsAddresses && (
            <div className="ls-addresses">
              {lsAddresses.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('GLOBAL.NO_DATA')} />
              ) : (
                lsAddresses.map((dept) => (
                  <div key={dept.department_id} className="ls-dept">
                    <div className="ls-dept-name">{dept.department_name}</div>
                    {dept.addresses.length === 0 ? (
                      <div className="ls-empty">{t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.NO_ADDRESS')}</div>
                    ) : (
                      dept.addresses.map((addr) => (
                        <div key={addr.address} className="ls-row">
                          <span className="ls-scope">
                            {addr.scope === 'department'
                              ? t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.PRINCIPAL')
                              : addr.section_name || t('SETTINGS.INTEGRATIONS.LIGHTSPEED_MAIL.SECTION')}
                          </span>
                          <Paragraph className="ls-address" copyable={{ text: addr.address }}>
                            {addr.address}
                          </Paragraph>
                        </div>
                      ))
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── OUTSOURCE (PARTNER AGENCIES) PAGE ─── */}
      {page === 'outsource' && (
        <div className="credentials-page outsource-page">
          {departmentId ? (
            <OutsourceAgenciesPanel departmentId={departmentId} accent={accent} />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('GLOBAL.NO_DATA')} />
          )}
          <div className="outsource-footer">
            <Button danger size="large" className="action-btn" loading={loading} onClick={handleUninstall}>
              {t('SETTINGS.INTEGRATIONS.DETAIL.UNINSTALL')}
            </Button>
          </div>
        </div>
      )}

      {/* ─── SUCCESS PAGE ─── */}
      {page === 'success' && (
        <div className="result-page">
          <div className="result-icon" style={{ background: `${accent}12` }}>
            <i className="icon-ok" style={{ color: accent, fontSize: 32 }} />
          </div>
          <h3 style={{ color: accent }}>
            {isTraining
              ? t('SETTINGS.INTEGRATIONS.DETAIL.PURCHASE_SUCCESS', { name: feature.title })
              : isEasyOnline && flowMode === 'install'
              ? t('EASY_ONLINE.INSTALL_PENDING_TITLE', { name: feature.title })
              : partnerInstallPending
              ? t('PARTNER_ACTIVATION.INSTALL_PENDING_TITLE', { name: feature.title })
              : t('SETTINGS.INTEGRATIONS.DETAIL.INSTALL_SUCCESS', { name: feature.title })}
          </h3>
          <p className="result-desc">
            {isTraining
              ? t('SETTINGS.INTEGRATIONS.DETAIL.PURCHASE_SUCCESS_DESC', { name: feature.title })
              : isEasyOnline && flowMode === 'install'
              ? t('EASY_ONLINE.INSTALL_PENDING_DESCRIPTION', { name: feature.title })
              : partnerInstallPending
              ? t('PARTNER_ACTIVATION.INSTALL_PENDING_DESCRIPTION', { name: feature.title })
              : dimonaInstalledToConnect
              ? t('DIMONA_PROCEDURE.INSTALL_SUCCESS')
              : t('SETTINGS.INTEGRATIONS.DETAIL.SUCCESS_DESCRIPTION', { name: feature.title })}
          </p>
          {/* the tile already works by hand while the secretariat links the account */}
          {!isTraining && isEasyOnline && flowMode === 'install' && (
            <p className="result-desc">{t('EASY_ONLINE.INSTALL_PENDING_MANUAL')}</p>
          )}
          {!isTraining && partnerInstallPending && (
            <p className="result-desc">{t(partnerActivationTextKeys(feature.name).installPendingManual, { name: feature.title })}</p>
          )}
          {dimonaInstalledToConnect && <DimonaProcedureLinks accent={accent} />}
          {/* Zenchef: set up covers-based staffing, and its services as the planning service periods */}
          {feature.name === ZENCHEF_SLUG && flowMode === 'install' && (
            <>
              <ZenchefSetupChecklist className="zenchef-services" accent={accent} />
              <ZenchefServicesProposal className="zenchef-services" accent={accent} />
            </>
          )}
          {suggestedDeps.length > 0 && (
            <div className="recommended-with">
              <span className="recommended-title">{t('SETTINGS.INTEGRATIONS.DETAIL.RECOMMENDED_WITH_TITLE')}</span>
              <div className="dep-chips">
                {suggestedDeps.map((dep) => (
                  <button key={dep.id} type="button" className="dep-chip" onClick={() => onOpenFeatureById?.(dep.id)}>
                    {dep.logo ? (
                      <img src={dep.logo} alt={dep.title} />
                    ) : (
                      <span className="chip-letter" style={{ color: accent }}>
                        {dep.title?.charAt(0)?.toUpperCase()}
                      </span>
                    )}
                    <span className="chip-title">{dep.title}</span>
                    <i className="icon-angle-right" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <Button
            size="large"
            type="primary"
            style={{ background: accent, borderColor: accent, borderRadius: 10, fontWeight: 600, minWidth: 160 }}
            onClick={handleClose}
          >
            {t('SETTINGS.INTEGRATIONS.DETAIL.DONE')}
          </Button>
        </div>
      )}

      {/* ─── UNINSTALLED PAGE ─── */}
      {page === 'uninstalled' && (
        <div className="result-page">
          <div className="result-icon" style={{ background: '#fef2f2' }}>
            <i className="icon-cancel" style={{ color: '#ef4444', fontSize: 32 }} />
          </div>
          <h3 style={{ color: '#ef4444' }}>
            {t('SETTINGS.INTEGRATIONS.DETAIL.UNINSTALL_SUCCESS', { name: feature.title })}
          </h3>
          <p className="result-desc">
            {t('SETTINGS.INTEGRATIONS.DETAIL.UNINSTALL_DESCRIPTION', { name: feature.title })}
          </p>
          <Button
            size="large"
            type="primary"
            style={{ background: accent, borderColor: accent, borderRadius: 10, fontWeight: 600, minWidth: 160 }}
            onClick={handleClose}
          >
            {t('SETTINGS.INTEGRATIONS.DETAIL.DONE')}
          </Button>
        </div>
      )}
    </Modal>
  );
};

export default styled(IntegrationDetailModal)`
  .ant-modal-body {
    padding: 0;
  }

  .modal-header {
    display: flex;
    align-items: flex-start;
    gap: 20px;
    padding: 36px 40px 28px;
    .header-mark {
      border-radius: 18px;
      box-shadow: 0 2px 16px rgba(0, 0, 0, 0.06);
    }

    .header-logo {
      width: 76px;
      height: 76px;
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 16px rgba(0, 0, 0, 0.06);
      img {
        width: 48px;
        height: 48px;
        object-fit: contain;
      }
      .logo-letter {
        font-size: 32px;
        font-weight: 700;
      }
    }
    .header-info {
      flex: 1;
      .header-top-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
        h2 {
          font-size: 24px;
          font-weight: 700;
          color: #1a1a2e;
          margin: 0;
          line-height: 1.2;
        }
        .preferred-badge {
          font-size: 10px;
          font-weight: 700;
          color: #fff;
          padding: 3px 10px;
          border-radius: 6px;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          white-space: nowrap;
        }
      }
      .header-desc {
        font-size: 12px;
        color: #4a5568;
        margin: 0 0 6px 0;
        line-height: 1.5;
      }
      .header-company {
        font-size: 13px;
        color: #9ca3af;
      }
    }
  }

  .modal-alert-wrapper {
    padding: 0 40px;
    margin-top: 20px;
    margin-bottom: 0;
    .ant-alert {
      border-radius: 10px;
      .ant-alert-message {
        font-size: 13px;
        font-weight: 500;
      }
    }
  }

  .modal-body-layout {
    display: flex;
    min-height: 340px;
  }

  .body-left {
    flex: 1;
    padding: 28px 32px 32px 40px;
    overflow-y: auto;
    max-height: 480px;
    .section {
      margin-bottom: 24px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      color: #9ca3af;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 12px 0;
    }
    .body-description {
      font-size: 12px;
      color: #374151;
      line-height: 1.8;
      margin: 0;
    }
    .body-description-md {
      p {
        margin: 0 0 12px 0;
        &:last-child {
          margin-bottom: 0;
        }
      }
      ul,
      ol {
        margin: 0 0 12px 0;
        padding-left: 20px;
      }
      li {
        margin-bottom: 4px;
      }
      strong {
        font-weight: 700;
        color: #111827;
      }
      a {
        color: #2563eb;
        text-decoration: underline;
      }
    }
    .video-wrapper {
      position: relative;
      aspect-ratio: 16 / 9;
      border-radius: 12px;
      overflow: hidden;
      background: #f9fafb;
      iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: none;
      }
    }
    .images-gallery {
      display: flex;
      gap: 12px;
      overflow-x: auto;
      padding-bottom: 4px;
      .image-wrapper {
        flex-shrink: 0;
        width: 280px;
        height: 180px;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #f0f2f5;
        background: #f9fafb;
        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      }
      &.single .image-wrapper {
        width: 100%;
        height: 240px;
      }
    }
    .info-pills {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .info-pill {
      flex: 1;
      min-width: 140px;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      background: #f9fafb;
      border-radius: 12px;
      border: 1px solid #f0f2f5;
      .pill-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        i {
          font-size: 16px;
        }
      }
      .pill-label {
        display: block;
        font-size: 10px;
        font-weight: 600;
        color: #9ca3af;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      .pill-value {
        display: block;
        font-size: 13px;
        font-weight: 600;
        color: #1a1a2e;
        margin-top: 1px;
      }
    }
  }

  .body-sidebar {
    width: 260px;
    flex-shrink: 0;
    border-left: 1px solid #f0f2f5;
    padding: 28px 28px 32px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    .sidebar-status {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid;
      .status-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      &.pending {
        background: #f9731610;
        border-color: #f9731640;
        color: #c2410c;
        font-weight: 600;
        font-size: 14px;
        cursor: help;
      }
    }
    .sidebar-price-block {
      .price-amount {
        display: block;
        font-size: 15px;
        font-weight: 600;
        color: #1a1a2e;
        line-height: 1.3;
      }
      .price-sub {
        display: block;
        font-size: 12px;
        color: #9ca3af;
        margin-top: 3px;
      }
      .price-free {
        color: #16a34a;
        font-weight: 700;
      }
    }
    .sidebar-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      .action-btn {
        border-radius: 10px;
        font-weight: 600;
        height: 44px;
        font-size: 14px;
        &.primary-action {
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
        }
      }
      .pack-lock-btn {
        white-space: normal;
        height: auto;
        min-height: 44px;
        line-height: 1.3;
        padding: 8px 14px;
      }
    }
    .pack-lock-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;
      padding: 20px 18px;
      border-radius: 14px;
      background: #f9fafb;
      border: 1px solid #eef0f4;
      .pack-lock-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        i {
          font-size: 18px;
        }
      }
      .pack-lock-title {
        font-size: 14px;
        font-weight: 700;
        color: #1a1a2e;
        margin: 4px 0 0;
      }
      .pack-lock-desc {
        font-size: 12.5px;
        color: #6b7280;
        line-height: 1.5;
        margin: 0 0 6px;
      }
      .pack-lock-btn {
        margin-top: 2px;
      }
    }
    .requires-block {
      display: flex;
      flex-direction: column;
      gap: 10px;
      .requires-title {
        font-size: 11px;
        font-weight: 700;
        color: #9ca3af;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }
    .sidebar-legals {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 8px;
      border-top: 1px solid #f0f2f5;
      a {
        font-size: 12px;
        color: #9ca3af;
        text-decoration: underline;
        transition: color 0.2s;
        &:hover {
          color: #6b7280;
        }
      }
    }
  }

  /* ─── PAID CONFIRMATION PAGE ─── */
  .confirm-paid-page {
    .confirm-paid-header {
      padding: 28px 35px;
      h4 {
        font-size: 20px;
        color: #fff;
        font-weight: 700;
        margin: 0;
      }
    }
    .confirm-paid-body {
      padding: 24px 35px 32px;
      p {
        font-size: 14px;
        color: #444;
        line-height: 1.7;
        margin: 0;
      }
      .confirm-input {
        margin-top: 18px;
      }
      .confirm-paid-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 24px;
        .ant-btn {
          border-radius: 10px;
          font-weight: 600;
          min-width: 130px;
        }
      }
    }
  }

  /* ─── CREDENTIALS PAGE ─── */
  .credentials-page {
    padding: 32px 40px 40px;
    max-width: 560px;
    margin: 0 auto;

    .back-btn {
      padding: 0;
      color: #7f8894;
      font-size: 13px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 4px;
      i {
        font-size: 14px;
      }
      &:hover {
        color: #1a1a2e;
      }
    }

    .credentials-title {
      font-size: 20px;
      font-weight: 700;
      color: #1a1a2e;
      margin: 0 0 6px 0;
    }
    .credentials-subtitle {
      font-size: 14px;
      color: #7f8894;
      margin: 0 0 28px 0;
    }

    .install-guide.ant-alert {
      margin-bottom: 20px;
      text-align: left;
      border-radius: 8px;
      // Shyfter pastel red (colors.redExtraLight / redLight / red)
      background: #fcf3f1;
      border-color: #ffcfc8;
      color: #7a2e24;

      .ant-alert-icon {
        color: #ed6e5d;
      }

      .ant-alert-message,
      .ant-alert-description {
        color: inherit;
      }

      a {
        color: #c0392b;
        text-decoration: underline;
      }

      ol {
        margin: 4px 0 0;
        padding-left: 18px;
      }
    }

    .field-description {
      font-size: 12px;
      color: #9ca3af;
    }

    .ant-form-item-label > label {
      font-weight: 500;
      color: #374151;
    }

    .credentials-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
      .ant-btn {
        border-radius: 10px;
        font-weight: 600;
        min-width: 120px;
      }
    }
  }

  /* ─── LIGHTSPEED (EMAIL EXPORT) CONFIG PAGE ─── */
  .ls-config-page {
    max-width: 720px;
    .ls-howto {
      border-radius: 10px;
      margin-bottom: 16px;
      background: #f0fdf4;
      border-color: #bbf7d0;
      .ant-alert-icon {
        color: #22c55e;
      }
      .ls-steps {
        margin: 6px 0 0 0;
        padding-left: 18px;
        font-size: 13px;
        color: #374151;
        line-height: 1.6;
        li {
          margin-bottom: 2px;
        }
      }
    }
    .ls-status {
      border-radius: 10px;
      margin-bottom: 20px;
      .ant-alert-message {
        font-size: 13px;
        font-weight: 500;
      }
    }
    .ls-loading {
      display: flex;
      justify-content: center;
      padding: 24px 0;
    }
    .ls-addresses {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .ls-dept {
      .ls-dept-name {
        font-size: 13px;
        font-weight: 700;
        color: #1a1a2e;
        margin-bottom: 8px;
      }
      .ls-empty {
        font-size: 12px;
        color: #9ca3af;
        font-style: italic;
      }
    }
    .ls-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      background: #f9fafb;
      border: 1px solid #f0f2f5;
      border-radius: 10px;
      margin-bottom: 8px;
      &:last-child {
        margin-bottom: 0;
      }
      .ls-scope {
        flex-shrink: 0;
        min-width: 110px;
        font-size: 12px;
        font-weight: 600;
        color: #6b7280;
      }
      .ls-address {
        flex: 1;
        min-width: 0;
        margin: 0 !important;
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        font-size: 13px;
        color: #1a1a2e;
        white-space: nowrap;
        overflow-x: auto;
      }
    }
  }

  /* ─── OUTSOURCE (PARTNER AGENCIES) PAGE ─── */
  .outsource-page {
    max-width: 640px;
    .os-loading {
      display: flex;
      justify-content: center;
      padding: 32px 0;
    }
    .os-count {
      font-size: 13px;
      font-weight: 600;
      color: #6b7280;
      margin-bottom: 16px;
    }
    .os-search {
      margin-bottom: 16px;
      border-radius: 10px;
    }
    .os-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .os-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: #f9fafb;
      border: 1px solid #f0f2f5;
      border-radius: 12px;
      .os-agency {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 12px;
        img {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          object-fit: contain;
          background: #fff;
          border: 1px solid #eef0f4;
          flex-shrink: 0;
        }
        .os-initials {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 15px;
          flex-shrink: 0;
        }
        .os-name {
          font-size: 14px;
          font-weight: 600;
          color: #1a1a2e;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .os-badge {
          flex-shrink: 0;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          padding: 2px 8px;
          border-radius: 6px;
        }
      }
      .os-btn {
        border-radius: 10px;
        font-weight: 600;
        min-width: 120px;
        flex-shrink: 0;
      }
    }
    .outsource-footer {
      display: flex;
      justify-content: flex-end;
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid #f0f2f5;
      .action-btn {
        border-radius: 10px;
        font-weight: 600;
        height: 44px;
      }
    }
  }

  .result-page {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56px 48px 48px;
    text-align: center;
    .zenchef-services {
      max-width: 480px;
      margin-bottom: 24px;
      padding: 16px;
      border-radius: 10px;
      background: #f8fafc;
    }
    .result-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 24px;
    }
    h3 {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 10px 0;
    }
    .result-desc {
      font-size: 15px;
      color: #6b7280;
      line-height: 1.6;
      margin: 0 0 32px 0;
      max-width: 420px;
    }
  }

  .dep-chips {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
  }
  .dep-chip {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    background: #f9fafb;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s ease;
    &:hover {
      border-color: #d9dee7;
      background: #f3f5f8;
    }
    img {
      width: 24px;
      height: 24px;
      object-fit: contain;
      flex-shrink: 0;
    }
    .chip-letter {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
      background: #fff;
      border: 1px solid #eef0f4;
      flex-shrink: 0;
    }
    .chip-title {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      color: #1a1a2e;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    i {
      font-size: 12px;
      color: #9ca3af;
      flex-shrink: 0;
    }
  }
  .recommended-with {
    width: 100%;
    max-width: 360px;
    margin: 0 0 28px;
    .recommended-title {
      display: block;
      font-size: 11px;
      font-weight: 700;
      color: #9ca3af;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 10px;
      text-align: center;
    }
  }
`;
