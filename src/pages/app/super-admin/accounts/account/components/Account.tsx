import apiV3 from '@/api/v3';
import AuthContext from '@/context';
import { useWindowSize } from '@/hooks/use-window-size';
import colors from '@/styles/colors';
import { ACCOUNT_TYPES_FINANCES, ACCOUNT_TYPES_ONBOARDING, ACCOUNT_TYPES_OTHERS } from '@/types/account.model';
import { IAccountPricing } from '@/types/pricing.model';
import { formatPrice, handleError, SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS } from '@/utils';
import { EditOutlined } from '@ant-design/icons';
import { Button, Card, Col, DatePicker, Form, message, Modal, Row, Select, Tag, Tooltip } from 'antd';
import { SelectValue } from 'antd/es/select';
import { FormInstance } from 'antd/lib/form';
import Axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';
import Bank from '../../../accounting/customers/customer/components/bank';
import Mastercard from '../../../accounting/customers/customer/components/mastercard';
import Sepa from '../../../accounting/customers/customer/components/sepa';
import Visa from '../../../accounting/customers/customer/components/visa';
import ScheduleMigrationForm, {
  MigrationSegment,
  ScheduleMigrationValue,
} from '../../../accounting/pricing-migration/ScheduleMigrationForm';
import ModalSetupPricing from './ModalSetupPricing';
moment.tz.setDefault('Atlantic/Reykjavik');

const PRICING_API = process.env.REACT_APP_API_URL + '/v3/super-admin/accounting/pricing';

interface AccountCurrentPricing {
  onNewPricing: boolean;
  pricing: 'new' | 'packs' | 'old';
  packs?: { packName: string; priceFormatted: string }[];
  options?: {
    featureName: string;
    group?: string | null;
    totalFormatted: string;
    quantity?: number;
    priceFormatted?: string;
    totalUsers?: number;
  }[];
  totalFormatted?: string;
  totalCentimes?: number;
  monthlyCentimes?: number;
  isYearly?: boolean;
  billingPeriod?: string;
  includedUsers?: number;
  oldDetail?: { description: string; amountFormatted: string }[];
  oldTotalCentimes?: number;
  /** On old pricing: the paid features installed that the old pricing does not hold, so not billed. */
  addedFeatures?: { name: string; title: string; priceFormatted: string }[];
  pendingNewPricing?: boolean;
  pendingUntil?: string | null;
  migrationEmailTemplate?: 'large' | 'mid' | 'small' | null;
  migrationNotificationRecipients?: string[];
  migrationEmail30dSentAt?: string | null;
  migrationEmail3dSentAt?: string | null;
  migrationEmail1dSentAt?: string | null;
  pendingPricingDetail?: AccountCurrentPricing | null;
  accountEmail?: string | null;
  accountInvoiceEmail?: string | null;
}

interface AccountInvoicesData {
  subscriptionBillingPeriod: 'yearly' | 'monthly' | null;
  totalInvoicedFormatted?: string;
}

const { Option } = Select;

interface Props {
  className?: string;
  form: FormInstance<any>;
  currentSettings: Partial<IAdminAccountSettings>;
  setCurrentSettings: React.Dispatch<React.SetStateAction<Partial<IAdminAccountSettings>>>;
  onPricingSuccess?: () => void;
  /** When creating a new account (/new/new), callback to store pricing payload to send with create-account. */
  onSavePricingForNewAccount?: (payload: any) => void;
  /** The stored pricing payload for new account (to display summary). */
  newAccountPricing?: any;
  /** When prefilling a new account from an accepted offer, seed the pricing modal from this offer. */
  seedFromOfferId?: string | null;
}

const Actions: React.FC<Props> = ({
  className,
  form,
  currentSettings,
  setCurrentSettings,
  onPricingSuccess,
  onSavePricingForNewAccount,
  newAccountPricing,
  seedFromOfferId,
}) => {
  /** @ts-ignore */
  const { departmentId, accountId } = useParams();
  const {
    state: { userDetails },
  } = useContext(AuthContext);

  const [modalSetupPricingVisible, setModalSetupPricingVisible] = useState<boolean>(false);
  const [editPendingModalVisible, setEditPendingModalVisible] = useState(false);
  const [editPendingDate, setEditPendingDate] = useState<string | null>(null);
  const [editPendingSubmitting, setEditPendingSubmitting] = useState(false);
  const [editMigrationModalVisible, setEditMigrationModalVisible] = useState(false);
  const [editMigrationValue, setEditMigrationValue] = useState<ScheduleMigrationValue>({
    date: null,
    segment: null,
    recipients: [],
    sendEmail: true,
  });
  const [editMigrationSubmitting, setEditMigrationSubmitting] = useState(false);
  const [deleteMigrationSubmitting, setDeleteMigrationSubmitting] = useState(false);
  const [accountCurrentPricing, setAccountCurrentPricing] = useState<AccountCurrentPricing | null>(null);
  const [accountInvoices, setAccountInvoices] = useState<AccountInvoicesData | null>(null);
  const [loadingPricingSummary, setLoadingPricingSummary] = useState(false);

  const [usersToInvoice, setUsersToInvoice] = useState<number>(0);
  const [currentAccountType, setCurrentAccountType] = useState<string>('');
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);

  const { windowSize } = useWindowSize();

  const setupPricingEnabled = true;

  const fetchPricingSummary = useCallback(() => {
    if (!accountId || accountId === 'new') return;
    setLoadingPricingSummary(true);
    const params: Record<string, string> = {};
    if (departmentId && departmentId !== 'new') params.departmentId = departmentId;
    Promise.all([
      Axios.get<AccountCurrentPricing>(`${PRICING_API}/accounts/${accountId}/current-pricing`, { params }),
      Axios.get<AccountInvoicesData>(`${PRICING_API}/accounts/${accountId}/invoices`, { params }).catch(() => null),
    ])
      .then(([currentRes, invoicesRes]) => {
        setAccountCurrentPricing(currentRes.data);
        setAccountInvoices(invoicesRes?.data ?? null);
      })
      .catch(() => setAccountCurrentPricing(null))
      .finally(() => setLoadingPricingSummary(false));
  }, [accountId, departmentId]);

  useEffect(() => {
    fetchPricingSummary();
  }, [fetchPricingSummary]);

  const handleUpdatePendingUntil = () => {
    if (!editPendingDate) {
      message.warning('Sélectionnez une date');
      return;
    }
    setEditPendingSubmitting(true);
    Axios.patch(`${PRICING_API}/accounts/${accountId}/pending-until`, { pendingUntil: editPendingDate })
      .then(() => {
        message.success(`Date de passage mise à jour au ${editPendingDate}`);
        setEditPendingModalVisible(false);
        setEditPendingDate(null);
        fetchPricingSummary();
      })
      .catch(handleError)
      .finally(() => setEditPendingSubmitting(false));
  };

  const openEditMigrationModal = () => {
    const existingRecipients = accountCurrentPricing?.migrationNotificationRecipients ?? [];
    const recipients =
      existingRecipients.length > 0
        ? existingRecipients
        : Array.from(
            new Set(
              [accountCurrentPricing?.accountEmail, accountCurrentPricing?.accountInvoiceEmail]
                .filter((e): e is string => !!e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)),
            ),
          );
    setEditMigrationValue({
      date: accountCurrentPricing?.pendingUntil ?? null,
      segment: (accountCurrentPricing?.migrationEmailTemplate as MigrationSegment | null) ?? null,
      recipients,
      sendEmail: !!accountCurrentPricing?.migrationEmailTemplate,
    });
    setEditMigrationModalVisible(true);
  };

  const handleUpdateMigration = () => {
    if (!editMigrationValue.date) {
      message.warning('Sélectionnez une date');
      return;
    }
    if (editMigrationValue.sendEmail && !editMigrationValue.segment) {
      message.warning('Sélectionnez un type de client');
      return;
    }
    if (editMigrationValue.sendEmail && editMigrationValue.recipients.length === 0) {
      message.warning('Au moins un destinataire est requis');
      return;
    }
    setEditMigrationSubmitting(true);
    Axios.patch(`${PRICING_API}/accounts/${accountId}/pending-until`, {
      pendingUntil: editMigrationValue.date,
      migrationEmailTemplate: editMigrationValue.sendEmail ? editMigrationValue.segment : null,
      migrationNotificationRecipients: editMigrationValue.sendEmail ? editMigrationValue.recipients : [],
    })
      .then(() => {
        message.success('Migration mise à jour');
        setEditMigrationModalVisible(false);
        fetchPricingSummary();
      })
      .catch(handleError)
      .finally(() => setEditMigrationSubmitting(false));
  };

  const handleDeleteMigration = () => {
    Modal.confirm({
      title: 'Annuler le passage au nouveau pricing ?',
      content:
        'Le pack planifié, ses features et l\'abonnement seront supprimés. Le client repassera sur son ancien pricing.',
      okText: 'Annuler le passage',
      okButtonProps: { danger: true },
      cancelText: 'Retour',
      onOk: () => {
        setDeleteMigrationSubmitting(true);
        return Axios.delete(`${PRICING_API}/accounts/${accountId}/pending-pricing`)
          .then(() => {
            message.success('Passage annulé');
            fetchPricingSummary();
          })
          .catch(handleError)
          .finally(() => setDeleteMigrationSubmitting(false));
      },
    });
  };

  const isAuthorized = !!userDetails && SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails.email!);

  const onUpdateSubscriptionDate = async (field: string, date: moment.Moment | null) => {
    if (!date) return;
    try {
      await apiV3(`v3/super-admin/${accountId}/subscription-date`, {
        method: 'PATCH',
        body: JSON.stringify({
          [field]: date.format('YYYY-MM-DD'),
        }),
      });
      message.success('Subscription date updated successfully');
      form.setFieldsValue({ [field]: date });
      setCurrentSettings({ ...currentSettings, [field]: date });
    } catch (error) {
      handleError(error);
    }
  };

  useEffect(() => {
    getAccountPaymentMethods();
  }, [accountId]);

  const getAccountPaymentMethods = async () => {
    if (accountId == 'new') {
      return;
    }
    try {
      const { response } = await apiV3(`v3/super-admin/${accountId}/payment-methods`);
      setPaymentMethods(response as any);
    } catch (error) {
      handleError(error);
    }
  };

  useEffect(() => {
    setUsersToInvoice(currentSettings?.department?.stats?.total_users || 0);
    if (currentSettings.accountType) {
      setCurrentAccountType(currentSettings.accountType);
    }
  }, [currentSettings]);

  const onSetupPricing = () => setModalSetupPricingVisible(true);

  const onAccountTypeChange = (e: SelectValue) => {
    if (currentSettings.hasPaymentMethod && e == 'ONBOARDING FINISHED') {
      Modal.confirm({
        className: 'modal-danger',
        title: 'Attention',
        icon: null,
        content:
          'Attention, ce client a déjà mis sa méthode de paiement ! Il sera automatiquement passé en PAID et sa souscription commencera à partir de demain',
        cancelButtonProps: { hidden: true },
        okText: 'OK',
        okType: 'danger',
        onOk: () => {
          setCurrentAccountType('PAID');
          form.setFieldsValue({ accountType: 'PAID' });
        },
      });
    } else {
      setCurrentAccountType(e as string);
    }
  };

  return (
    <div className={`${className} card-shadow`}>
      <Row style={{ margin: 0, marginBottom: 0 }} gutter={[10, 10]}>
        <Col span={8}>
          <Form.Item label="Type de compte" name={'accountType'} rules={[{ required: true }]}>
            <Select
              getPopupContainer={(trigger) => trigger}
              placeholder="Choisir un type de compte"
              disabled={
                !!userDetails && !['1', '17'].includes(userDetails.id) && currentSettings.accountType == 'BLOCKED'
              }
              onChange={onAccountTypeChange}
            >
              <Select.OptGroup key="Onboarding">
                {ACCOUNT_TYPES_ONBOARDING.map((ACCOUNT_TYPE) => {
                  const { text, value } = ACCOUNT_TYPE;
                  return (
                    <Option key={value} value={value}>
                      {text}
                    </Option>
                  );
                })}
              </Select.OptGroup>
              <Select.OptGroup key="Others">
                {ACCOUNT_TYPES_OTHERS.map((ACCOUNT_TYPE) => {
                  const { text, value } = ACCOUNT_TYPE;
                  return (
                    <Option key={value} value={value}>
                      {text}
                    </Option>
                  );
                })}
                {ACCOUNT_TYPES_FINANCES.map((ACCOUNT_TYPE) => {
                  const { text, value } = ACCOUNT_TYPE;
                  return (
                    <Option
                      disabled={!SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails?.email!)}
                      key={value}
                      value={value}
                    >
                      {text}
                    </Option>
                  );
                })}
              </Select.OptGroup>
            </Select>
          </Form.Item>
        </Col>
        {!paymentMethods || paymentMethods.length === 0 ? (
          <Col span={8} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
            <span>No payment methods</span>
          </Col>
        ) : (
          (() => {
            const defaultPm = paymentMethods.find((pm: any) => pm.default) || paymentMethods[0];
            return (
              <Col
                span={8}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {defaultPm.method_type === 'sepa_debit' ? (
                    <Sepa />
                  ) : defaultPm.card_brand && defaultPm.card_brand.toLowerCase() === 'visa' ? (
                    <Visa />
                  ) : defaultPm.card_brand && defaultPm.card_brand.toLowerCase() === 'mastercard' ? (
                    <Mastercard />
                  ) : (
                    <Bank />
                  )}
                  {defaultPm.card_brand ? defaultPm.card_brand.toUpperCase() : ''} ••••{' '}
                  {defaultPm.card_last4 || defaultPm.bank_last4}
                </span>
              </Col>
            );
          })()
        )}
        {currentAccountType == 'PAID' && (
          <Col span={8}>
            <Form.Item
              shouldUpdate={(prevValues, currentValues) =>
                prevValues.next_invoice !== currentValues.next_invoice ||
                prevValues.first_invoice !== currentValues.first_invoice
              }
            >
              {({ getFieldValue }) => {
                const isNextInvoiceSet = getFieldValue('next_invoice') !== null;
                const fieldName = isNextInvoiceSet ? 'next_invoice' : 'first_invoice';

                return (
                  <Form.Item label={isNextInvoiceSet ? 'Next invoice' : 'First invoice'}>
                    <DatePicker
                      value={getFieldValue(fieldName)}
                      onChange={(date) => {
                        if (isAuthorized) {
                          onUpdateSubscriptionDate(fieldName, date);
                        } else {
                          form.setFieldsValue({ [fieldName]: date });
                        }
                      }}
                      disabled={!isAuthorized}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                );
              }}
            </Form.Item>
          </Col>
        )}
        {currentAccountType == 'TRIAL' && (
          <Col span={8}>
            <Form.Item label="Trial end date" name={['account', 'trial_end_date']}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        )}
      </Row>
      {/* Loading: show placeholder */}
      {loadingPricingSummary && <div style={{ marginBottom: 10, color: '#888' }}>Chargement du pricing…</div>}

      {/* New pricing: Card with packs, users, boosters (only when client is on new pricing and total > 0; else show as old) */}
      {!loadingPricingSummary &&
        accountCurrentPricing?.onNewPricing &&
        accountCurrentPricing.packs &&
        accountCurrentPricing.packs.length > 0 &&
        (accountCurrentPricing.totalCentimes == null || accountCurrentPricing.totalCentimes > 0) && (
          <Card size="small" style={{ marginBottom: 10, maxWidth: 480 }}>
            <Tag style={{ marginBottom: 10 }}>Nouveaux prix</Tag>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                <strong>Pack :</strong>{' '}
                {accountCurrentPricing.packs.map((p) => `${p.packName} (${p.priceFormatted})`).join(', ')}
              </div>
              {(() => {
                const included = accountCurrentPricing.includedUsers ?? 20;
                const extraUsersOpt = accountCurrentPricing.options?.find(
                  (o) => o.featureName?.toLowerCase() === 'extra-users',
                );
                const totalUsers = extraUsersOpt?.totalUsers ?? included;
                const extraUsers = Math.max(0, totalUsers - included);
                return (
                  <div>
                    <div>
                      <strong>Users :</strong> {totalUsers} ({included} inclus
                      {extraUsers > 0 ? ` + ${extraUsers} extra` : ''})
                    </div>
                    {extraUsersOpt && extraUsers > 0 && extraUsersOpt.quantity != null && (
                      <div style={{ marginLeft: 0 }}>
                        {extraUsers} extra users ({extraUsersOpt.quantity} pack{extraUsersOpt.quantity > 1 ? 's' : ''} ×{' '}
                        {extraUsersOpt.priceFormatted ?? '—'}) — {extraUsersOpt.totalFormatted}
                      </div>
                    )}
                  </div>
                );
              })()}
              {(() => {
                const allPaidFeatures = accountCurrentPricing.packs?.flatMap((p: any) => p.paidFeatures || []) || [];
                const allFreeFeatures = accountCurrentPricing.packs?.flatMap((p: any) => p.freeFeatures || []) || [];
                const packFeatureNames = new Set([
                  ...allPaidFeatures.map((f: any) => f.name),
                  ...allFreeFeatures.map((f: any) => f.name),
                ]);
                const extraOptions = (accountCurrentPricing.options || []).filter(
                  (o: any) =>
                    (o.group === 'boosters' || o.group === 'integrations') &&
                    o.featureName?.toLowerCase() !== 'extra-users' &&
                    !packFeatureNames.has(o.featureName),
                );
                if (extraOptions.length === 0) return null;
                return (
                  <div>
                    <strong>Features payantes :</strong>
                    <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                      {extraOptions.map((o: any) => (
                        <li key={o.featureName}>
                          {o.featureName} — {o.totalFormatted}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
              {accountCurrentPricing.totalFormatted && (
                <div style={{ fontWeight: 'bold', fontSize: 14 }}>Total : {accountCurrentPricing.totalFormatted}</div>
              )}
              {(accountCurrentPricing.billingPeriod || accountInvoices?.subscriptionBillingPeriod) && (
                <div style={{ fontSize: 13, color: '#555' }}>
                  Abonnement :{' '}
                  <Tag>
                    {accountCurrentPricing.billingPeriod ??
                      (accountInvoices?.subscriptionBillingPeriod === 'yearly' ? 'Annuel' : 'Mensuel')}
                  </Tag>
                </div>
              )}
            </div>
          </Card>
        )}

      {/* Old pricing: display as before (or when new pricing but total is 0) */}
      {!loadingPricingSummary &&
        accountCurrentPricing &&
        (!accountCurrentPricing.onNewPricing || !accountCurrentPricing.packs?.length) && (
          <Card size="small" style={{ marginBottom: 10, maxWidth: 480 }}>
            <Tag style={{ marginBottom: 10 }}>
              {accountCurrentPricing.pricing == 'old' ? 'Ancien prix' : 'Prix par modules'}
            </Tag>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {accountCurrentPricing.oldDetail && accountCurrentPricing.oldDetail.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {accountCurrentPricing.oldDetail.map((d, i) => (
                    <span key={i}>
                      {d.description} — {d.amountFormatted}
                    </span>
                  ))}
                </div>
              )}
              {accountCurrentPricing.totalFormatted && (
                <div style={{ fontWeight: 'bold', fontSize: 14 }}>
                  Total :{' '}
                  {accountInvoices?.subscriptionBillingPeriod === 'yearly' &&
                  accountCurrentPricing.oldTotalCentimes != null &&
                  accountCurrentPricing.oldTotalCentimes > 0
                    ? (() => {
                        const monthlyEur = accountCurrentPricing.oldTotalCentimes / 100;
                        const yearlyEur = monthlyEur * 12 * 0.85;
                        const monthlyEquiv = yearlyEur / 12;
                        return (
                          <>
                            {yearlyEur.toLocaleString('fr-BE', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            €/an (−15 %) —{' '}
                            {monthlyEquiv.toLocaleString('fr-BE', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            €/mois
                          </>
                        );
                      })()
                    : accountCurrentPricing.totalFormatted}
                </div>
              )}
              {accountInvoices?.subscriptionBillingPeriod && (
                <div style={{ fontSize: 13, color: '#555' }}>
                  Abonnement :{' '}
                  <Tag>{accountInvoices.subscriptionBillingPeriod === 'yearly' ? 'Annuel' : 'Mensuel'}</Tag>
                </div>
              )}
              {accountCurrentPricing.addedFeatures && accountCurrentPricing.addedFeatures.length > 0 && (
                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>
                  <strong>Features ajoutées</strong>{' '}
                  <span style={{ fontSize: 13, color: '#888' }}>(hors ancien pricing, non incluses dans le total)</span>
                  <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                    {accountCurrentPricing.addedFeatures.map((feature) => (
                      <li key={feature.name}>
                        {feature.title}
                        {feature.title !== feature.name && (
                          <span style={{ color: '#888' }}> ({feature.name})</span>
                        )} — {feature.priceFormatted}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        )}

      {!loadingPricingSummary &&
        accountCurrentPricing?.pendingNewPricing &&
        accountCurrentPricing.pendingPricingDetail && (
          <Card
            size="small"
            style={{
              marginBottom: 10,
              maxWidth: 480,
              background: '#fff7e6',
              borderColor: '#ffd591',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, color: '#d46b08' }}>
                  Nouveau pricing planifié au {accountCurrentPricing.pendingUntil}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Tooltip title="Modifier date / template / destinataires">
                    <Button
                      type="ghost"
                      size="small"
                      icon={<EditOutlined />}
                      style={{ color: '#d46b08' }}
                      onClick={openEditMigrationModal}
                    />
                  </Tooltip>
                  <Tooltip title="Annuler le passage">
                    <Button
                      type="ghost"
                      size="small"
                      danger
                      onClick={handleDeleteMigration}
                      loading={deleteMigrationSubmitting}
                    >
                      Annuler
                    </Button>
                  </Tooltip>
                </div>
              </div>
              {accountCurrentPricing.migrationEmailTemplate && (
                <div style={{ fontSize: 13, color: '#555' }}>
                  <strong>Type de client :</strong>{' '}
                  <Tag color="orange">
                    {accountCurrentPricing.migrationEmailTemplate === 'large'
                      ? 'Grand compte'
                      : accountCurrentPricing.migrationEmailTemplate === 'mid'
                      ? 'Mid-market'
                      : 'Petit compte'}
                  </Tag>
                </div>
              )}
              {accountCurrentPricing.migrationNotificationRecipients &&
                accountCurrentPricing.migrationNotificationRecipients.length > 0 && (
                  <div style={{ fontSize: 13, color: '#555' }}>
                    <strong>Destinataires :</strong>{' '}
                    {accountCurrentPricing.migrationNotificationRecipients.join(', ')}
                  </div>
                )}
              {/* Reminders belong to the scheduled migration flow, which is the only thing that
                  sets migrationEmailTemplate. The pricing switch campaign leaves it empty on
                  purpose, precisely so PricingMigrationRemindersJob never picks the pack up, so
                  showing J-30 / J-3 / J-1 there would announce three mails that cannot exist. */}
              <div style={{ fontSize: 13, color: '#555', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <strong>Rappels :</strong>
                {accountCurrentPricing.migrationEmailTemplate ? (
                  <>
                    <Tag color={accountCurrentPricing.migrationEmail30dSentAt ? 'green' : 'default'}>
                      J-30 {accountCurrentPricing.migrationEmail30dSentAt ? '✓' : '·'}
                    </Tag>
                    <Tag color={accountCurrentPricing.migrationEmail3dSentAt ? 'green' : 'default'}>
                      J-3 {accountCurrentPricing.migrationEmail3dSentAt ? '✓' : '·'}
                    </Tag>
                    <Tag color={accountCurrentPricing.migrationEmail1dSentAt ? 'green' : 'default'}>
                      J-1 {accountCurrentPricing.migrationEmail1dSentAt ? '✓' : '·'}
                    </Tag>
                  </>
                ) : (
                  <Tooltip title="Bascule annoncée par la campagne de switch tarifaire. Aucun rappel J-30, J-3 ou J-1 n'est programmé : le job de rappel ne prend que les bascules planifiées à la main.">
                    <Tag color="blue">BATCH NO RAPPEL</Tag>
                  </Tooltip>
                )}
              </div>
              {accountCurrentPricing.pendingPricingDetail.packs &&
                accountCurrentPricing.pendingPricingDetail.packs.length > 0 && (
                  <div>
                    <strong>Pack :</strong>{' '}
                    {accountCurrentPricing.pendingPricingDetail.packs
                      .map((p) => `${p.packName} (${p.priceFormatted})`)
                      .join(', ')}
                  </div>
                )}
              {(() => {
                const pd = accountCurrentPricing.pendingPricingDetail;
                const included = pd.includedUsers ?? 20;
                const extraUsersOpt = pd.options?.find((o) => o.featureName?.toLowerCase() === 'extra-users');
                const totalUsers = extraUsersOpt?.totalUsers ?? included;
                const extraUsers = Math.max(0, totalUsers - included);
                return (
                  <div>
                    <div>
                      <strong>Users :</strong> {totalUsers} ({included} inclus
                      {extraUsers > 0 ? ` + ${extraUsers} extra` : ''})
                    </div>
                    {extraUsersOpt && extraUsers > 0 && extraUsersOpt.quantity != null && (
                      <div>
                        {extraUsers} extra users ({extraUsersOpt.quantity} pack{extraUsersOpt.quantity > 1 ? 's' : ''} ×{' '}
                        {extraUsersOpt.priceFormatted ?? '—'}) — {extraUsersOpt.totalFormatted}
                      </div>
                    )}
                  </div>
                );
              })()}
              {(() => {
                const pd = accountCurrentPricing.pendingPricingDetail;
                const pendingPackFeatureNames = new Set([
                  ...(pd.packs?.flatMap((p: any) => (p.paidFeatures || []).map((f: any) => f.name)) || []),
                  ...(pd.packs?.flatMap((p: any) => (p.freeFeatures || []).map((f: any) => f.name)) || []),
                ]);
                const filteredOptions = (pd.options || []).filter(
                  (o) =>
                    (o.group === 'boosters' || o.group === 'integrations') &&
                    o.featureName.toLowerCase() !== 'extra-users' &&
                    !pendingPackFeatureNames.has(o.featureName),
                );
                if (filteredOptions.length === 0) return null;
                return (
                  <div>
                    <strong>Boosters :</strong>
                    <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                      {filteredOptions.map((o) => (
                        <li key={o.featureName}>
                          {o.featureName} — {o.totalFormatted}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
              {accountCurrentPricing.pendingPricingDetail.totalFormatted && (
                <div style={{ fontWeight: 'bold', fontSize: 14 }}>
                  Total : {accountCurrentPricing.pendingPricingDetail.totalFormatted}
                </div>
              )}
              {(accountCurrentPricing.pendingPricingDetail.billingPeriod ||
                accountInvoices?.subscriptionBillingPeriod) && (
                <div style={{ fontSize: 13, color: '#555' }}>
                  Abonnement :{' '}
                  <Tag>
                    {accountCurrentPricing.pendingPricingDetail.billingPeriod ??
                      (accountInvoices?.subscriptionBillingPeriod === 'yearly' ? 'Annuel' : 'Mensuel')}
                  </Tag>
                </div>
              )}
            </div>
          </Card>
        )}

      {!loadingPricingSummary &&
        !accountCurrentPricing &&
        currentSettings.pricing &&
        currentSettings.pricing.length > 0 && (
          <Card size="small" style={{ marginBottom: 10, maxWidth: 480 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {currentSettings.pricing.filter((price: IAccountPricing) => price.yearly).length > 0 && (
                <Button
                  style={{
                    display: 'inline-block',
                    width: 'fit-content',
                    borderRadius: 8,
                    borderWidth: 2,
                    padding: '6px 15px',
                    color: colors.blueLightPastel,
                    borderColor: colors.blueLightPastel,
                  }}
                >
                  Yearly
                </Button>
              )}
              {currentSettings.pricing.map((pricing, i) => (
                <span key={i}>
                  <span style={{ fontWeight: 'bold' }}>{formatPrice(pricing.special_price || pricing.price)}</span>
                  <span> — {pricing.desc}</span>
                </span>
              ))}
              <div style={{ marginTop: 6, fontWeight: 'bold', fontSize: 14 }}>
                TOTAL :{' '}
                {formatPrice(
                  currentSettings.pricing.reduce(
                    (value: number, pricing: IAccountPricing) =>
                      value +
                      (pricing.yearly
                        ? (pricing.special_price || pricing.price) * 12 * 0.85
                        : pricing.special_price || pricing.price),
                    0,
                  ),
                )}
                {currentSettings.pricing.find((pricing: IAccountPricing) => pricing.yearly) ? ' /an' : ' /mois'}
              </div>
            </div>
          </Card>
        )}
      {accountId === 'new' && newAccountPricing && (
        <Card
          size="small"
          style={{
            marginBottom: 10,
            maxWidth: 480,
            borderColor: '#b7eb8f',
            background: '#f6ffed',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontWeight: 600, color: '#389e0d' }}>Nouveau pricing configuré</div>
            <div>Pack ID : {newAccountPricing.packId}</div>
            {newAccountPricing.totalUsers && newAccountPricing.totalUsers > 20 && (
              <div>Users : {newAccountPricing.totalUsers}</div>
            )}
            <div>Facturation : {newAccountPricing.billingPeriod === 'yearly' ? 'Annuel' : 'Mensuel'}</div>
          </div>
        </Card>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Button type="primary" onClick={onSetupPricing} disabled={!setupPricingEnabled}>
          Setup pricing
        </Button>
      </div>
      <ModalSetupPricing
        visible={modalSetupPricingVisible}
        onClose={() => setModalSetupPricingVisible(false)}
        onSuccess={() => {
          setModalSetupPricingVisible(false);
          if (accountId !== 'new') {
            onPricingSuccess?.();
            fetchPricingSummary();
          }
        }}
        accountId={accountId}
        accountName={currentSettings.billing?.companyName || currentSettings.department?.companyName || 'Account'}
        departmentId={departmentId}
        initialBillingPeriod={accountInvoices?.subscriptionBillingPeriod ?? undefined}
        onSavePricingForNewAccount={onSavePricingForNewAccount}
        seedFromOfferId={seedFromOfferId}
      />
      <Modal
        visible={editPendingModalVisible}
        title="Modifier la date de passage"
        onCancel={() => {
          setEditPendingModalVisible(false);
          setEditPendingDate(null);
        }}
        onOk={handleUpdatePendingUntil}
        okText="Enregistrer"
        confirmLoading={editPendingSubmitting}
        okButtonProps={{ disabled: !editPendingDate }}
        destroyOnClose
      >
        <div style={{ marginBottom: 8 }}>Nouvelle date de passage au nouveau pricing :</div>
        <DatePicker
          onChange={(_date, dateString) => setEditPendingDate((dateString as string) || null)}
          disabledDate={(current) => current && current.isBefore(moment().startOf('day'))}
          style={{ width: '100%' }}
          placeholder="Date de passage"
        />
      </Modal>
      <Modal
        visible={editMigrationModalVisible}
        title="Modifier le passage au nouveau pricing"
        onCancel={() => setEditMigrationModalVisible(false)}
        onOk={handleUpdateMigration}
        okText="Enregistrer"
        confirmLoading={editMigrationSubmitting}
        destroyOnClose
        width={520}
      >
        <ScheduleMigrationForm
          value={editMigrationValue}
          onChange={setEditMigrationValue}
          defaultEmail={accountCurrentPricing?.accountEmail ?? null}
        />
      </Modal>
    </div>
  );
};

export default styled(Actions)``;
