import ImpersonateButton from '@/pages/app/components/ImpersonateButton';
import ModalOfferCreated from '@/pages/app/super-admin/accounting/pricing-migration/ModalOfferCreated';
import { offerEditBody } from '@/pages/app/super-admin/accounting/pricing-migration/offerEditBody';
import ModalUsageAnalytics, {
  UsageAnalyticsData,
} from '@/pages/app/super-admin/accounting/pricing-migration/ModalUsageAnalytics';
import ScheduleMigrationForm, {
  MigrationSegment,
  ScheduleMigrationValue,
} from '@/pages/app/super-admin/accounting/pricing-migration/ScheduleMigrationForm';
import { useQuoteItemOptions } from '@/pages/app/super-admin/accounting/quotes/new/hooks/use-quote-item-options';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { Button, Collapse, Divider, InputNumber, message, Modal, Popconfirm, Select, Spin, Table, Tag } from 'antd';
import { ColumnsType } from 'antd/es/table';
import Axios from 'axios';
import { withoutV4OnlyFeatures } from '@/lib/v4OnlyFeatures';
import moment from 'moment';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled, { createGlobalStyle } from 'styled-components';

const API = process.env.REACT_APP_API_URL + '/v3/super-admin/accounting/pricing';

const OFFER_VALIDITY_DAYS = 30;

interface PackFeature {
  id: number;
  slug?: string;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

interface Pack {
  id: number;
  name: string;
  price: number | null;
  priceFormatted: string | null;
  features: PackFeature[];
}

interface Feature {
  id: number;
  slug?: string;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

interface ExtraUsersPacksBreakdown {
  quantity: number;
  extraUsers: number;
  pricePerPackCentimes: number;
  pricePerPackFormatted: string;
  totalFormatted: string;
}

interface PricePreview {
  hasNewPricingPreview?: boolean;
  oldPriceFormatted: string;
  oldPriceYearlyFormatted?: string;
  oldPriceMonthlyEquivalentFormatted?: string | null;
  oldPriceCentimes?: number | null;
  newPriceFormatted?: string | null;
  newPriceYearlyFormatted?: string;
  newPriceMonthlyEquivalentFormatted?: string;
  /** Prix de base (catalogue + 20 users) pour affichage barré quand custom pack ou extra users */
  newPriceBaseFormatted?: string | null;
  newPriceBaseYearlyFormatted?: string | null;
  newPriceBaseMonthlyEquivalentFormatted?: string | null;
  newPriceBeforeDiscountFormatted?: string;
  newPriceBeforeDiscountYearlyFormatted?: string;
  newPriceBeforeDiscountMonthlyEquivalentFormatted?: string;
  newPriceCentimes?: number | null;
  customPriceEquivalentPercent?: number | null;
  oldDetail: { description: string; amountFormatted: string }[];
  newBreakdown?: {
    pack: { id: number; name: string; priceFormatted: string };
    packFeatures: PackFeature[];
    extraFeatures: PackFeature[];
    extraUsersPacks?: ExtraUsersPacksBreakdown | null;
  } | null;
}

interface AccountInvoice {
  id: string;
  invoiceId: string;
  date: string | null;
  totalFormatted: string;
  invoicePdfUrl: string | null;
}

interface AccountInvoicesData {
  invoices: AccountInvoice[];
  subscriptionBillingPeriod: 'yearly' | 'monthly' | null;
  yearlyMonthlyEquivalentFormatted: string | null;
  totalInvoicedFormatted: string;
}

interface CurrentPricingPack {
  id: number;
  packId: number;
  packName: string;
  priceFormatted: string;
  isCustomPrice: boolean;
  includedUsers?: number;
  pendingUntil?: string | null;
  features: { name: string; priceFormatted: string }[];
}

interface CurrentPricingOption {
  featureName: string;
  group?: string | null;
  priceFormatted: string;
  /** Prix unitaire en centimes (pour extra-users = prix par pack de 10). */
  priceCentimes?: number;
  quantity: number;
  totalFormatted: string;
  description: string;
  totalUsers?: number;
}

interface PaidAppNotInPricing {
  name: string;
  priceFormatted: string;
}

interface CurrentPricingData {
  onNewPricing: boolean;
  packs?: CurrentPricingPack[];
  options?: CurrentPricingOption[];
  oldDetail?: { description: string; amountFormatted: string }[];
  /** Apps payantes non incluses dans le pricing actuel (après le divider sous Ancien prix). */
  paidAppsNotInPricing?: PaidAppNotInPricing[];
  totalFormatted?: string;
  /** Monthly total in centimes (new pricing). Used for yearly display. */
  totalCentimes?: number;
  /** Ancien total HTVA en centimes (accounting_customer_current) — pour calcul % d'évolution. */
  oldTotalCentimes?: number;
  averageUsers?: number | null;
  /** Ancien pricing depuis account table : total users et inclus (30). */
  totalUsers?: number;
  includedUsers?: number;
  isYearly?: boolean;
  billingPeriod?: string;
  pendingNewPricing?: boolean;
  pendingUntil?: string | null;
  migrationEmailTemplate?: 'large' | 'mid' | 'small' | null;
  migrationNotificationRecipients?: string[];
  migrationCurrentRateOverrideCentimes?: number | null;
  pendingPricingDetail?: CurrentPricingData | null;
  accountEmail?: string | null;
  accountInvoiceEmail?: string | null;
}

/** Pack/features suggestion from GET suggested-pricing (only when account is not on new pricing). */
interface SuggestedPricingData {
  suggestedPackId: number | null;
  suggestedPackName: string | null;
  suggestedReferencePackId: number | null;
  suggestedReferencePackName: string | null;
  suggestedExtraFeatureIds: number[];
  suggestedTotalUsers: number | null;
  suggestedExplanation: string | null;
}

interface SimulatorAccount {
  accountId: string;
  departmentId: string;
  accountName: string;
  departmentName?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  accountId: string;
  accountName: string;
  departmentId?: string;
  /** When true: no "Ancien prix" column, no invoice list, submit to submit-pricing with pending approval message. */
  setupMode?: boolean;
  /** When true: shows account selector in header, title becomes "Pricing simulator". */
  simulatorMode?: boolean;
  /** Pre-select this billing period when the modal opens (e.g. from account's current subscription). */
  initialBillingPeriod?: 'monthly' | 'yearly' | null;
  /** When accountId === 'new', call this with the pricing body instead of POST; used for create-account flow. */
  onSaveForNewAccount?: (payload: any) => void;
  /** When set, the modal edits this existing offer (pre-filled) and submits via PATCH instead of creating a new one. */
  editOfferId?: string | null;
  /** When set, seed the pricing state from this offer (prefill for a new account) without changing the submit flow. */
  seedFromOfferId?: string | null;
}

const renderExpiryNotice = (expiresAt: string, status: string | null): string => {
  const current = moment(expiresAt).format('DD/MM/YYYY');
  if (status === 'refused') {
    return `Expire le ${current} — offre refusée, la validité n'est pas prolongée`;
  }
  const renewed = moment().add(OFFER_VALIDITY_DAYS, 'days').format('DD/MM/YYYY');
  return `Expire le ${current} — enregistrer prolonge la validité jusqu'au ${renewed}`;
};

const ModalSwitchToNewPricing: React.FC<Props> = ({
  visible,
  onClose,
  onSuccess,
  accountId: accountIdProp,
  accountName: accountNameProp,
  departmentId: departmentIdProp,
  setupMode = false,
  simulatorMode = false,
  initialBillingPeriod,
  onSaveForNewAccount,
  editOfferId = null,
  seedFromOfferId = null,
}) => {
  const [simulatorAccounts, setSimulatorAccounts] = useState<SimulatorAccount[]>([]);
  const [simulatorLoadingAccounts, setSimulatorLoadingAccounts] = useState(false);
  const [simulatorSelectedAccount, setSimulatorSelectedAccount] = useState<SimulatorAccount | null>(null);

  const accountId = simulatorMode && simulatorSelectedAccount ? simulatorSelectedAccount.accountId : accountIdProp;
  const accountName =
    simulatorMode && simulatorSelectedAccount
      ? `${simulatorSelectedAccount.accountName} (${simulatorSelectedAccount.accountId})`
      : simulatorMode
      ? 'Simulation'
      : accountNameProp;
  const departmentId =
    simulatorMode && simulatorSelectedAccount ? simulatorSelectedAccount.departmentId : departmentIdProp;

  useEffect(() => {
    if (!simulatorMode || !visible || simulatorAccounts.length > 0) return;
    setSimulatorLoadingAccounts(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/admin/accounts`, {
      params: { accountTypes: ['PAID', 'LEAD', 'FREE-TRIAL'] },
    })
      .then(({ data }) => setSimulatorAccounts(data))
      .catch(() => {})
      .finally(() => setSimulatorLoadingAccounts(false));
  }, [simulatorMode, visible]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  /** The Shyfter API v4's id: sold in the v4 app, kept out of every list here (lib/v4OnlyFeatures). */
  const [hiddenFeatureIds, setHiddenFeatureIds] = useState<number[]>([]);
  const [loadingPacks, setLoadingPacks] = useState(false);
  const [loadingFeatures, setLoadingFeatures] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pdfLangOpen, setPdfLangOpen] = useState(false);
  const [scheduleDateModalVisible, setScheduleDateModalVisible] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [scheduledSegment, setScheduledSegment] = useState<MigrationSegment | null>(null);
  const [scheduledRecipients, setScheduledRecipients] = useState<string[]>([]);
  const [scheduledSendEmail, setScheduledSendEmail] = useState<boolean>(true);
  const [scheduledCurrentRateOverride, setScheduledCurrentRateOverride] = useState<number | null>(null);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null);
  const [emailPreviewSubject, setEmailPreviewSubject] = useState<string | null>(null);
  const [emailPreviewLoading, setEmailPreviewLoading] = useState(false);
  const [emailPreviewError, setEmailPreviewError] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [accountInvoiceEmail, setAccountInvoiceEmail] = useState<string | null>(null);
  const [usageAnalyticsVisible, setUsageAnalyticsVisible] = useState(false);
  const [usageAnalyticsWithAi, setUsageAnalyticsWithAi] = useState<UsageAnalyticsData | null>(null);
  const [loadingUsageAnalytics, setLoadingUsageAnalytics] = useState(false);

  const [selectedPackId, setSelectedPackId] = useState<number | null>(null);
  const [basePackId, setBasePackId] = useState<number | null>(null);
  const [selectedExtraFeatureIds, setSelectedExtraFeatureIds] = useState<number[]>([]);
  const [customPackPrice, setCustomPackPrice] = useState<number | null>(null);
  const [customFeaturePrices, setCustomFeaturePrices] = useState<Record<number, number>>({});
  const [extraUsersPackPrice, setExtraUsersPackPrice] = useState<number | null>(35); // € per pack of 10; UI shows €/user = this/10
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [extraUsersPackQuantity, setExtraUsersPackQuantity] = useState<number>(0);
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [includedUsersCount, setIncludedUsersCount] = useState<number>(20);
  const [customFeatureQuantities, setCustomFeatureQuantities] = useState<Record<number, number>>({});
  const [onboardingPack, setOnboardingPack] = useState<string | null>(null);
  const [onboardingPrice, setOnboardingPrice] = useState<number | null>(null);
  const [posQuotaScope, setPosQuotaScope] = useState<'sections' | 'departments' | null>(null);
  const { quoteItemOptions } = useQuoteItemOptions();
  const [createdOffer, setCreatedOffer] = useState<{
    id: string;
    hash: string;
    public_url: string;
    expires_at: string;
  } | null>(null);
  const [offerCreatedModalOpen, setOfferCreatedModalOpen] = useState(false);
  const [offerExpiresAt, setOfferExpiresAt] = useState<string | null>(null);
  const [offerStatus, setOfferStatus] = useState<string | null>(null);

  const [preview, setPreview] = useState<PricePreview | null>(null);
  const [invoicesData, setInvoicesData] = useState<AccountInvoicesData | null>(null);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [currentPricing, setCurrentPricing] = useState<CurrentPricingData | null>(null);

  useEffect(() => {
    if (!visible) return;
    setAccountEmail(currentPricing?.accountEmail ?? null);
    setAccountInvoiceEmail(currentPricing?.accountInvoiceEmail ?? null);
  }, [visible, currentPricing]);
  const [loadingCurrentPricing, setLoadingCurrentPricing] = useState(false);
  const [suggestedPricing, setSuggestedPricing] = useState<SuggestedPricingData | null>(null);
  const [loadingSuggestedPricing, setLoadingSuggestedPricing] = useState(false);
  const initialBillingFromInvoicesRef = useRef(false);
  const defaultRecipientsAppliedRef = useRef(false);
  const currentRatePrefilledRef = useRef(false);
  const initialNewPricingPrefillDoneRef = useRef(false);
  const initialSuggestionPrefillDoneRef = useRef(false);
  const editSeededOfferRef = useRef<string | null>(null);

  const selectedPack = packs.find((p) => p.id === selectedPackId);
  const isCustomPack = selectedPack?.name === 'custom';
  const isOutsource = selectedPack?.name === 'outsource';
  const hasSSA = selectedPack?.features.some((f) => f.name === 'ssa') ?? false;
  // The POS quota scope is set in every internal pricing context (setup, migration, simulator, offer edit).
  // It is stored on the offer but never rendered in the client-facing offer (PDF / public page).
  const posFeature = features.find((f) => f.slug === 'point-of-sale' || f.name === 'point-of-sale');
  const posSelected =
    !!posFeature &&
    (selectedExtraFeatureIds.includes(posFeature.id) ||
      (selectedPack?.features?.some((f) => f.id === posFeature.id) ?? false));
  const showPosQuotaScope = posSelected;
  const effectiveTotalUsers =
    totalUsers ?? (extraUsersPackQuantity > 0 ? includedUsersCount + extraUsersPackQuantity * 10 : null);

  // Edit mode / prefill-from-offer: load the offer once and pre-fill the pricing state from its raw editable fields.
  useEffect(() => {
    if (!visible) {
      editSeededOfferRef.current = null;
      setOfferExpiresAt(null);
      setOfferStatus(null);
      return;
    }
    const seedId = editOfferId || seedFromOfferId;
    if (!seedId || editSeededOfferRef.current === seedId) return;
    const base = API.replace(/\/pricing$/, '');
    Axios.get(`${base}/offers/${seedId}`)
      .then(({ data }) => {
        const e = data && data.offer && data.offer.editable;
        if (!e) return;
        editSeededOfferRef.current = seedId;
        setOfferExpiresAt((data.offer && data.offer.expires_at) || null);
        setOfferStatus((data.offer && data.offer.status) || null);
        setSelectedPackId(e.pack_id != null ? e.pack_id : null);
        // An account created from an offer is billed on the period the customer accepted, not the one it was sent with.
        const period = (!editOfferId && data.offer.accepted_billing_period) || e.billing_period;
        setBillingPeriod(period === 'yearly' ? 'yearly' : 'monthly');
        setIncludedUsersCount(e.included_users != null ? e.included_users : 20);
        setCustomPackPrice(e.custom_pack_price != null ? e.custom_pack_price / 100 : null);
        setSelectedExtraFeatureIds(Array.isArray(e.extra_feature_ids) ? e.extra_feature_ids : []);
        setCustomFeaturePrices(e.custom_feature_prices || {});
        setCustomFeatureQuantities(e.custom_feature_quantities || {});
        setExtraUsersPackQuantity(e.extra_users_pack_quantity != null ? e.extra_users_pack_quantity : 0);
        setTotalUsers(e.total_users != null ? e.total_users : null);
        if (e.extra_users_pack_price != null) setExtraUsersPackPrice(e.extra_users_pack_price / 100);
        setOnboardingPack(e.onboarding_pack || null);
        setOnboardingPrice(e.onboarding_price != null ? e.onboarding_price / 100 : null);
        if (e.pos_quota_scope === 'sections' || e.pos_quota_scope === 'departments') {
          setPosQuotaScope(e.pos_quota_scope);
        }
      })
      .catch(handleError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editOfferId, seedFromOfferId]);

  const fetchPacks = useCallback(() => {
    setLoadingPacks(true);
    Axios.get<{ packs: Pack[] }>(`${API}/packs`)
      .then(({ data }) =>
        setPacks(
          (data.packs || []).map((pack) => ({
            ...pack,
            features: withoutV4OnlyFeatures(pack.features, (feature) => feature.slug),
          })),
        ),
      )
      .catch(handleError)
      .finally(() => setLoadingPacks(false));
  }, []);

  const fetchFeatures = useCallback(() => {
    setLoadingFeatures(true);
    Axios.get<{ features: Feature[] }>(`${API}/features`)
      .then(({ data }) => {
        const all = data.features || [];
        const shown = withoutV4OnlyFeatures(all, (feature) => feature.slug);
        // the price preview names its features by id only
        setHiddenFeatureIds(all.filter((feature) => !shown.includes(feature)).map((feature) => feature.id));
        setFeatures(shown);
      })
      .catch(handleError)
      .finally(() => setLoadingFeatures(false));
  }, []);

  const fetchInvoices = useCallback(() => {
    if (setupMode) return;
    setLoadingInvoices(true);
    const params: Record<string, unknown> = {};
    if (departmentId) params.departmentId = departmentId;
    Axios.get<AccountInvoicesData>(`${API}/accounts/${accountId}/invoices`, { params })
      .then(({ data }) => setInvoicesData(data))
      .catch(() => setInvoicesData(null))
      .finally(() => setLoadingInvoices(false));
  }, [accountId, departmentId, setupMode]);

  const fetchCurrentPricing = useCallback(() => {
    setLoadingCurrentPricing(true);
    const params: Record<string, unknown> = {};
    if (departmentId) params.departmentId = departmentId;
    Axios.get<CurrentPricingData>(`${API}/accounts/${accountId}/current-pricing`, { params })
      .then(({ data }) => setCurrentPricing(data))
      .catch(() => setCurrentPricing(null))
      .finally(() => setLoadingCurrentPricing(false));
  }, [accountId, departmentId]);

  const fetchSuggestedPricing = useCallback(() => {
    setLoadingSuggestedPricing(true);
    Axios.get<SuggestedPricingData>(`${API}/accounts/${accountId}/suggested-pricing`)
      .then(({ data }) => setSuggestedPricing(data))
      .catch(() => setSuggestedPricing(null))
      .finally(() => setLoadingSuggestedPricing(false));
  }, [accountId]);

  const buildPricePreviewParams = useCallback((): Record<string, unknown> | null => {
    if (!selectedPackId) {
      return null;
    }
    const params: Record<string, unknown> = { packId: selectedPackId, billingPeriod };
    if (departmentId) params.departmentId = departmentId;
    const customPackPriceCentimes =
      customPackPrice != null && customPackPrice > 0 ? Math.round(customPackPrice * 100) : null;
    const packCatalogueCentimes = selectedPack?.price ?? null;
    const hasCustomPackPrice =
      customPackPriceCentimes != null &&
      (packCatalogueCentimes == null || customPackPriceCentimes !== packCatalogueCentimes);
    if (hasCustomPackPrice && customPackPriceCentimes != null) {
      params.customPackPrice = customPackPriceCentimes;
    }
    // Envoyer chaque prix custom (y compris 0) en flat pour que le backend reçoive bien customFeaturePrices[id]=value
    Object.entries(customFeaturePrices).forEach(([featureId, centimes]) => {
      params[`customFeaturePrices[${featureId}]`] = centimes;
    });
    params.extraFeatureIds = selectedExtraFeatureIds;
    Object.entries(customFeatureQuantities).forEach(([featureId, qty]) => {
      params[`customFeatureQuantities[${featureId}]`] = qty;
    });
    params.includedUsers = includedUsersCount;
    if (effectiveTotalUsers != null && effectiveTotalUsers >= includedUsersCount) {
      params.totalUsers = effectiveTotalUsers;
      if (extraUsersPackPrice != null) {
        params.extraUsersPackPrice = Math.round(extraUsersPackPrice * 100);
      }
    } else if (extraUsersPackPrice != null && extraUsersPackQuantity > 0) {
      params.extraUsersPackPrice = Math.round(extraUsersPackPrice * 100);
      params.extraUsersPackQuantity = Math.max(0, Math.floor(extraUsersPackQuantity));
    }
    return params;
  }, [
    departmentId,
    selectedPackId,
    selectedPack,
    billingPeriod,
    customPackPrice,
    customFeaturePrices,
    customFeatureQuantities,
    selectedExtraFeatureIds,
    extraUsersPackPrice,
    extraUsersPackQuantity,
    effectiveTotalUsers,
    includedUsersCount,
  ]);

  const fetchPreview = useCallback(() => {
    const params = buildPricePreviewParams();
    if (!params) {
      setPreview(null);
      return;
    }
    setLoadingPreview(true);
    const previewAccountId = accountId === 'new' ? '0' : accountId;
    Axios.get<PricePreview>(`${API}/accounts/${previewAccountId}/price-preview`, { params })
      .then(({ data }) => setPreview(data))
      .catch(() => setPreview(null))
      .finally(() => setLoadingPreview(false));
  }, [accountId, buildPricePreviewParams]);

  const fetchEmailPreview = useCallback(() => {
    const params = buildPricePreviewParams();
    if (!params || !scheduledSegment || !scheduledDate) {
      setEmailPreviewHtml(null);
      return;
    }
    params.segment = scheduledSegment;
    params.pendingUntil = scheduledDate;
    if (scheduledCurrentRateOverride != null) {
      params.currentRateOverride = Math.round(scheduledCurrentRateOverride * 100);
    }
    setEmailPreviewLoading(true);
    setEmailPreviewError(false);
    const previewAccountId = accountId === 'new' ? '0' : accountId;
    Axios.get<{ html: string; subject: string; currentRateCentimes?: number | null }>(
      `${API}/accounts/${previewAccountId}/migration-email-preview`,
      {
        params,
      },
    )
      .then(({ data }) => {
        setEmailPreviewHtml(data.html ?? null);
        setEmailPreviewSubject(data.subject ?? null);
        // Pré-remplir le champ "current rate" avec le montant calculé côté serveur (une seule fois, tant que l'utilisateur n'a rien saisi).
        if (!currentRatePrefilledRef.current && data.currentRateCentimes != null) {
          currentRatePrefilledRef.current = true;
          setScheduledCurrentRateOverride((prev) => (prev != null ? prev : data.currentRateCentimes! / 100));
        }
      })
      .catch(() => {
        setEmailPreviewHtml(null);
        setEmailPreviewError(true);
      })
      .finally(() => setEmailPreviewLoading(false));
  }, [accountId, buildPricePreviewParams, scheduledSegment, scheduledDate, scheduledCurrentRateOverride]);

  useEffect(() => {
    if (!scheduleDateModalVisible || !scheduledSendEmail || !scheduledSegment || !scheduledDate) {
      setEmailPreviewHtml(null);
      setEmailPreviewError(false);
      return;
    }
    const timer = setTimeout(() => fetchEmailPreview(), 350);
    return () => clearTimeout(timer);
  }, [scheduleDateModalVisible, scheduledSendEmail, scheduledSegment, scheduledDate, preview, fetchEmailPreview]);

  useEffect(() => {
    if (visible) {
      fetchPacks();
      fetchFeatures();
      if (accountId !== 'new') {
        fetchInvoices();
        fetchCurrentPricing();
        fetchSuggestedPricing();
      } else {
        setInvoicesData(null);
        setCurrentPricing(null);
        setSuggestedPricing(null);
      }
    } else {
      setInvoicesData(null);
      setCurrentPricing(null);
      setSuggestedPricing(null);
      initialBillingFromInvoicesRef.current = false;
    }
  }, [visible, accountId, fetchPacks, fetchFeatures, fetchInvoices, fetchCurrentPricing, fetchSuggestedPricing]);

  useEffect(() => {
    if (visible && accountId && accountId !== 'new') {
      setLoadingUsageAnalytics(true);
      setUsageAnalyticsWithAi(null);
      Axios.get<UsageAnalyticsData>(`${API}/accounts/${accountId}/usage-analytics`)
        .then(({ data }) => setUsageAnalyticsWithAi(data))
        .catch(() => setUsageAnalyticsWithAi(null))
        .finally(() => setLoadingUsageAnalytics(false));
    }
  }, [visible, accountId]);

  useEffect(() => {
    if (!visible || !currentPricing) return;
    const extraUsersOpt = currentPricing.options?.find((o) => o.featureName?.toLowerCase() === 'extra-users');
    const includedUsers = currentPricing.includedUsers ?? 10;
    let rawTotal: number | null = extraUsersOpt?.totalUsers ?? currentPricing.totalUsers ?? null;
    if (rawTotal == null && currentPricing.oldDetail?.length && !currentPricing.onNewPricing) {
      const oldDetailList = currentPricing.oldDetail;
      let includedFromDetail: number | null = null;
      let extraFromDetail: number | null = null;
      for (const d of oldDetailList) {
        const desc = d.description ?? '';
        const utilisateursMatch = desc.match(/(\d+)\s*utilisateurs?/i);
        if (utilisateursMatch && includedFromDetail == null) {
          includedFromDetail = parseInt(utilisateursMatch[1], 10);
        }
        const usersPackageMatch = desc.match(/\+\s*(\d+)\s*users?\s*package/i);
        if (usersPackageMatch) {
          extraFromDetail = parseInt(usersPackageMatch[1], 10);
        }
      }
      if (includedFromDetail != null) {
        rawTotal = includedFromDetail + (extraFromDetail ?? 0);
      }
    }
    if (rawTotal == null) return;
    const isOldFromAccount = includedUsers === 10;
    const extra = isOldFromAccount ? Math.max(0, rawTotal - 10) : Math.max(0, rawTotal - includedUsers);
    const displayTotal = Math.max(includedUsersCount, isOldFromAccount ? 10 + extra : rawTotal);
    setTotalUsers(displayTotal);
    if (displayTotal >= includedUsersCount) {
      setExtraUsersPackQuantity(Math.ceil((displayTotal - includedUsersCount) / 10));
    }
  }, [visible, currentPricing]);

  /** Pre-fill pack, extra features and users when account is already on new pricing OR has a pending migration (Voir / Modifier). */
  useEffect(() => {
    if (!visible || !currentPricing || !packs.length || !features.length || initialNewPricingPrefillDoneRef.current) {
      return;
    }
    const source: CurrentPricingData | null = currentPricing.onNewPricing
      ? currentPricing
      : currentPricing.pendingNewPricing && currentPricing.pendingPricingDetail
      ? currentPricing.pendingPricingDetail
      : null;
    if (!source || !source.packs?.length) {
      return;
    }
    const firstPack = source.packs[0];
    const packId = firstPack.packId;
    setSelectedPackId(packId);
    if (firstPack.includedUsers != null) {
      setIncludedUsersCount(firstPack.includedUsers);
    }
    const packFeatureSlugs = (firstPack.features ?? []).map((f: any) => f.name);
    const optionFeatureNames = (source.options ?? []).map((o) => o.featureName);
    const extraSlugs = optionFeatureNames.filter((name) => name && !packFeatureSlugs.includes(name));
    const extraIds = extraSlugs
      .map((slug) => features.find((f: any) => f.slug === slug || f.name === slug)?.id)
      .filter((id): id is number => id != null);
    setSelectedExtraFeatureIds(extraIds);
    const extraUsersOpt = source.options?.find((o) => o.featureName?.toLowerCase() === 'extra-users');
    if (extraUsersOpt?.totalUsers != null) {
      const base = firstPack.includedUsers ?? 20;
      const users = Math.max(base, extraUsersOpt.totalUsers);
      setTotalUsers(users);
      setExtraUsersPackQuantity(Math.ceil((users - base) / 10));
    }
    if (extraUsersOpt != null) {
      // Pré-sélectionner le prix (y compris 0) pour que la preview envoie la bonne valeur
      if (extraUsersOpt.priceCentimes != null) {
        setExtraUsersPackPrice(extraUsersOpt.priceCentimes / 100);
      } else if (extraUsersOpt.priceFormatted) {
        const parsed = parseFloat(
          extraUsersOpt.priceFormatted.replace(/\s/g, '').replace(',', '.').replace('€', '').trim(),
        );
        if (!Number.isNaN(parsed)) {
          setExtraUsersPackPrice(parsed);
        }
      }
    }
    if (firstPack.isCustomPrice && firstPack.priceFormatted) {
      const parsed = parseFloat(firstPack.priceFormatted.replace(/\s/g, '').replace(',', '.').replace('€', ''));
      if (!Number.isNaN(parsed)) {
        setCustomPackPrice(parsed);
      }
    }
    // Pré-sélectionner les prix des boosters (y compris 0) pour que la preview envoie les bonnes valeurs
    const customPrices: Record<number, number> = {};
    (source.options ?? []).forEach((opt) => {
      if (opt.featureName?.toLowerCase() === 'extra-users') return;
      if (opt.priceCentimes == null) return;
      const featureId = features.find((f: any) => f.slug === opt.featureName || f.name === opt.featureName)?.id;
      if (featureId != null) {
        customPrices[featureId] = opt.priceCentimes;
      }
    });
    if (Object.keys(customPrices).length > 0) {
      setCustomFeaturePrices(customPrices);
    }
    const quantities: Record<number, number> = {};
    (source.options ?? []).forEach((opt) => {
      if (opt.featureName?.toLowerCase() === 'extra-users') return;
      if (opt.quantity != null && opt.quantity > 1) {
        const featureId = features.find((f: any) => f.slug === opt.featureName || f.name === opt.featureName)?.id;
        if (featureId != null) {
          quantities[featureId] = opt.quantity;
        }
      }
    });
    if (source.isYearly || source.billingPeriod === 'Annuel' || source.billingPeriod === 'Yearly') {
      setBillingPeriod('yearly');
    }
    if (Object.keys(quantities).length > 0) {
      setCustomFeatureQuantities(quantities);
    }
    const posOption = (currentPricing.options ?? []).find(
      (o: any) => o.featureName === 'point-of-sale' && (o.scope === 'sections' || o.scope === 'departments'),
    );
    if (posOption) {
      setPosQuotaScope((posOption as any).scope);
    }
    initialNewPricingPrefillDoneRef.current = true;
  }, [visible, currentPricing, packs, features]);

  /** Pre-fill schedule sub-modal fields when account already has a pending migration. */
  useEffect(() => {
    if (!visible || !currentPricing) return;
    if (currentPricing.pendingNewPricing && currentPricing.pendingUntil) {
      setScheduledDate(currentPricing.pendingUntil);
      setScheduledSegment((currentPricing.migrationEmailTemplate as MigrationSegment | null) ?? null);
      setScheduledSendEmail(!!currentPricing.migrationEmailTemplate);
      if (currentPricing.migrationNotificationRecipients && currentPricing.migrationNotificationRecipients.length > 0) {
        setScheduledRecipients(currentPricing.migrationNotificationRecipients);
      }
      if (currentPricing.migrationCurrentRateOverrideCentimes != null) {
        setScheduledCurrentRateOverride(currentPricing.migrationCurrentRateOverrideCentimes / 100);
        currentRatePrefilledRef.current = true;
      }
    }
  }, [visible, currentPricing]);

  /** Default recipients = [account.email, account.invoice_email] when nothing is already set (applied once per modal open). */
  useEffect(() => {
    if (!visible) return;
    if (defaultRecipientsAppliedRef.current) return;
    if (currentPricing?.pendingNewPricing) {
      defaultRecipientsAppliedRef.current = true;
      return;
    }
    if (!accountEmail && !accountInvoiceEmail) return;
    const defaults = [accountEmail, accountInvoiceEmail]
      .map((e) => (typeof e === 'string' ? e.trim() : ''))
      .filter((e) => e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    const unique = Array.from(new Set(defaults));
    if (unique.length > 0) {
      setScheduledRecipients(unique);
    }
    defaultRecipientsAppliedRef.current = true;
  }, [visible, accountEmail, accountInvoiceEmail, currentPricing?.pendingNewPricing]);

  /** Pre-fill pack and extra features from suggested-pricing call (migration only; when already on new pricing or pending migration we use confirmed packs/options above). */
  useEffect(() => {
    if (
      !visible ||
      !currentPricing ||
      currentPricing.onNewPricing ||
      currentPricing.pendingNewPricing ||
      !suggestedPricing ||
      suggestedPricing.suggestedPackId == null ||
      !packs.length ||
      !features.length ||
      initialSuggestionPrefillDoneRef.current
    ) {
      return;
    }
    const suggestedPackId = suggestedPricing.suggestedPackId;
    const refId = suggestedPricing.suggestedReferencePackId ?? undefined;
    const packExists = packs.some((p) => p.id === suggestedPackId);
    if (!packExists) return;
    setSelectedPackId(suggestedPackId);
    if (refId != null) {
      setBasePackId(refId);
    }
    const selectedPack = packs.find((p) => p.id === suggestedPackId);
    const basePackForFeatures = refId != null ? packs.find((p) => p.id === refId) : selectedPack;
    const basePackFeatureIds = (basePackForFeatures?.features ?? [])
      .map((f: any) => f.id)
      .filter((id): id is number => id != null);
    const suggestedIds = suggestedPricing.suggestedExtraFeatureIds ?? [];
    const extraIds = suggestedIds.filter((id) => features.some((f) => f.id === id) && !basePackFeatureIds.includes(id));
    setSelectedExtraFeatureIds(extraIds);
    const totalUsersSuggested = suggestedPricing.suggestedTotalUsers ?? null;
    if (totalUsersSuggested != null) {
      const users = Math.max(includedUsersCount, totalUsersSuggested);
      setTotalUsers(users);
      setExtraUsersPackQuantity(Math.ceil((users - includedUsersCount) / 10));
    }
    initialSuggestionPrefillDoneRef.current = true;
  }, [visible, currentPricing, suggestedPricing, packs, features]);

  // Pre-select yearly when account is on yearly (from prop or from invoices once loaded)
  useEffect(() => {
    if (!visible) return;
    if (initialBillingPeriod === 'yearly') {
      setBillingPeriod('yearly');
      return;
    }
    if (invoicesData?.subscriptionBillingPeriod === 'yearly' && !initialBillingFromInvoicesRef.current) {
      setBillingPeriod('yearly');
      initialBillingFromInvoicesRef.current = true;
    }
  }, [visible, initialBillingPeriod, invoicesData?.subscriptionBillingPeriod]);

  useEffect(() => {
    if (!visible) return;
    if (selectedPackId) {
      fetchPreview();
    } else {
      setPreview(null);
    }
  }, [
    visible,
    selectedPackId,
    billingPeriod,
    customPackPrice,
    customFeaturePrices,
    customFeatureQuantities,
    selectedExtraFeatureIds,
    extraUsersPackPrice,
    extraUsersPackQuantity,
    effectiveTotalUsers,
    includedUsersCount,
    fetchPreview,
  ]);

  const buildBody = () => {
    const body: Record<string, unknown> = { packId: selectedPackId, billingPeriod };
    body.includedUsers = includedUsersCount;
    if (customPackPrice != null && customPackPrice > 0) {
      body.customPackPrice = Math.round(customPackPrice * 100);
    }
    if (Object.keys(customFeaturePrices).length) {
      body.customFeaturePrices = Object.fromEntries(
        Object.entries(customFeaturePrices).map(([k, v]) => [String(k), v]),
      );
    }
    if (Object.keys(customFeatureQuantities).length) {
      body.customFeatureQuantities = { ...customFeatureQuantities };
    }
    if (selectedExtraFeatureIds.length) body.extraFeatureIds = selectedExtraFeatureIds;
    if (effectiveTotalUsers != null && effectiveTotalUsers >= includedUsersCount) {
      body.totalUsers = effectiveTotalUsers;
      if (effectiveTotalUsers > includedUsersCount && extraUsersPackPrice != null) {
        body.extraUsersPackPrice = Math.round(extraUsersPackPrice * 100);
      }
    } else if (extraUsersPackQuantity > 0) {
      body.extraUsersPackQuantity = Math.max(0, Math.floor(extraUsersPackQuantity));
      if (extraUsersPackPrice != null) {
        body.extraUsersPackPrice = Math.round(extraUsersPackPrice * 100);
      }
    }
    if (onboardingPack && onboardingPrice != null && onboardingPrice > 0) {
      body.onboardingPack = onboardingPack;
      body.onboardingPrice = Math.round(onboardingPrice * 100);
    }
    if (showPosQuotaScope && posQuotaScope) {
      body.posQuotaScope = posQuotaScope;
    }
    return body;
  };

  const handleGeneratePdf = (lang: string = 'fr') => {
    if (!selectedPackId) {
      message.warning('Choisissez un pack');
      return;
    }
    setSubmitting(true);
    const body = buildBody();
    if (accountId !== 'new') {
      body.accountId = accountId;
    }
    body.lang = lang;
    Axios.post(`${API}/generate-pdf`, body, { responseType: 'blob' })
      .then((response) => {
        const blob = new Blob([response.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      })
      .catch(handleError)
      .finally(() => setSubmitting(false));
  };

  const handleCreateOffer = (lang: string = 'fr') => {
    if (!selectedPackId) {
      message.warning('Choisissez un pack');
      return;
    }
    if (showPosQuotaScope && !posQuotaScope) {
      message.warning('Choisissez le périmètre du quota point-of-sale (Sections ou Departments)');
      return;
    }
    setSubmitting(true);
    const body = buildBody();
    if (accountId !== 'new') {
      body.accountId = accountId;
    }
    body.lang = lang;
    const base = API.replace(/\/pricing$/, '');
    if (editOfferId) {
      Axios.patch(`${base}/offers/${editOfferId}`, offerEditBody(body))
        .then(({ data }) => {
          const changed = Array.isArray(data && data.changed_fields) ? data.changed_fields : [];
          if (!changed.length) {
            message.info('Aucune modification');
          } else {
            const until = data && data.expires_at ? moment(data.expires_at).format('DD/MM/YYYY') : null;
            message.success(until ? `Offre modifiée — valide jusqu'au ${until}` : 'Offre modifiée');
          }
          onSuccess();
          onClose();
        })
        .catch(handleError)
        .finally(() => setSubmitting(false));
      return;
    }
    Axios.post(`${base}/offers`, body)
      .then(({ data }) => {
        setCreatedOffer(data);
        setOfferCreatedModalOpen(true);
      })
      .catch(handleError)
      .finally(() => setSubmitting(false));
  };

  const handleOk = () => {
    if (!selectedPackId) {
      message.warning('Choisissez un pack');
      return;
    }

    if (simulatorMode) {
      handleCreateOffer();
      return;
    }

    if (showPosQuotaScope && !posQuotaScope) {
      message.warning('Choisissez le périmètre du quota point-of-sale (Sections ou Departments)');
      return;
    }

    setSubmitting(true);
    const body = buildBody();

    if (accountId === 'new' && onSaveForNewAccount) {
      onSaveForNewAccount(body);
      message.success('Pricing enregistré. Enregistrez le formulaire pour créer le compte avec ce pricing.');
      onSuccess();
      onClose();
      setSubmitting(false);
      return;
    }

    const endpoint = setupMode ? 'submit-pricing' : 'switch-to-new-pricing';
    const successMsg = setupMode ? 'Pricing mis à jour.' : 'Compte passé au nouveau pricing';
    Axios.post(`${API}/accounts/${accountId}/${endpoint}`, body)
      .then(() => {
        message.success(successMsg);
        onSuccess();
        onClose();
      })
      .catch(handleError)
      .finally(() => setSubmitting(false));
  };

  const handleScheduleConfirm = () => {
    if (!selectedPackId) {
      message.warning('Choisissez un pack');
      return;
    }
    if (!scheduledDate) {
      message.warning('Sélectionnez une date de passage');
      return;
    }
    if (scheduledSendEmail && !scheduledSegment) {
      message.warning('Sélectionnez un type de client (template de mail)');
      return;
    }
    const recipients = scheduledRecipients.length > 0 ? scheduledRecipients : accountEmail ? [accountEmail] : [];
    if (scheduledSendEmail && recipients.length === 0) {
      message.warning('Au moins un destinataire est requis');
      return;
    }
    if (showPosQuotaScope && !posQuotaScope) {
      message.warning('Choisissez le périmètre du quota point-of-sale (Sections ou Departments)');
      return;
    }

    setSubmitting(true);
    const body = buildBody();
    body.pendingUntil = scheduledDate;
    body.migrationEmailTemplate = scheduledSendEmail ? scheduledSegment : null;
    body.migrationNotificationRecipients = scheduledSendEmail ? recipients : [];
    body.currentRateOverride =
      scheduledSendEmail && scheduledCurrentRateOverride != null ? Math.round(scheduledCurrentRateOverride * 100) : null;

    const endpoint = setupMode ? 'submit-pricing' : 'switch-to-new-pricing';
    Axios.post(`${API}/accounts/${accountId}/${endpoint}`, body)
      .then(() => {
        message.success(`Passage planifié au ${scheduledDate}`);
        setScheduleDateModalVisible(false);
        setScheduledDate(null);
        setScheduledSegment(null);
        setScheduledRecipients([]);
        setScheduledSendEmail(true);
        setScheduledCurrentRateOverride(null);
        currentRatePrefilledRef.current = false;
        onSuccess();
        onClose();
      })
      .catch(handleError)
      .finally(() => setSubmitting(false));
  };

  const handleClose = () => {
    initialNewPricingPrefillDoneRef.current = false;
    initialSuggestionPrefillDoneRef.current = false;
    defaultRecipientsAppliedRef.current = false;
    currentRatePrefilledRef.current = false;
    setSuggestedPricing(null);
    setSelectedPackId(null);
    setBasePackId(null);
    setSelectedExtraFeatureIds([]);
    setCustomPackPrice(null);
    setCustomFeaturePrices({});
    setExtraUsersPackPrice(35);
    setTotalUsers(null);
    setExtraUsersPackQuantity(0);
    setBillingPeriod('monthly');
    setIncludedUsersCount(20);
    setCustomFeatureQuantities({});
    setOnboardingPack(null);
    setOnboardingPrice(null);
    setPosQuotaScope(null);
    setScheduleDateModalVisible(false);
    setScheduledDate(null);
    setScheduledSegment(null);
    setScheduledRecipients([]);
    setScheduledSendEmail(true);
    setScheduledCurrentRateOverride(null);
    setPreview(null);
    setInvoicesData(null);
    setCurrentPricing(null);
    onClose();
  };

  const [skipping, setSkipping] = useState(false);
  const handleSkip = () => {
    setSkipping(true);
    Axios.post(`${API}/accounts/${accountId}/skip-migration`)
      .then(() => {
        message.success('Compte skippé — placé en fin de liste.');
        onSuccess();
        handleClose();
      })
      .catch(handleError)
      .finally(() => setSkipping(false));
  };

  const ssaFeatureIds = React.useMemo(() => {
    return features.filter((f) => f.group === 'ssa').map((f) => f.id);
  }, [features]);

  const checkInOutFeature = features.find((f: any) => f.slug === 'check-in-out-at-work');
  const attributesFeature = features.find((f: any) => f.slug === 'attributes');
  const dailyDimonaFeature = features.find((f: any) => f.slug === 'daily-dimona');
  const dimonaFeature = features.find((f: any) => f.slug === 'dimona');

  const addDependency = (next: number[], dep: { id: number } | undefined, free: boolean): number[] => {
    if (!dep || next.includes(dep.id)) return next;
    const packFeatureIds = selectedPack ? selectedPack.features.map((f: any) => f.id) : [];
    if (packFeatureIds.includes(dep.id)) return next;
    const updated = [...next, dep.id];
    if (free) {
      setCustomFeaturePrices((p) => ({ ...p, [dep.id]: 0 }));
    }
    return updated;
  };

  const removeDependency = (
    next: number[],
    prev: number[],
    dep: { id: number } | undefined,
    free: boolean,
  ): number[] => {
    if (!dep || !prev.includes(dep.id)) return next;
    if (free) {
      const isAutoInstalled = customFeaturePrices[dep.id] === 0;
      if (!isAutoInstalled) return next;
      setCustomFeaturePrices((p) => {
        const n = { ...p };
        delete n[dep.id];
        return n;
      });
    }
    return next.filter((id) => id !== dep.id);
  };

  const toggleExtraFeature = (featureId: number) => {
    const isSsaFeature = ssaFeatureIds.includes(featureId);
    const isCheckInOut = checkInOutFeature && featureId === checkInOutFeature.id;
    const isDailyDimona = dailyDimonaFeature && featureId === dailyDimonaFeature.id;

    setSelectedExtraFeatureIds((prev) => {
      if (prev.includes(featureId)) {
        let next = prev.filter((id) => id !== featureId);
        if (isCheckInOut) {
          next = removeDependency(next, prev, attributesFeature, true);
        }
        if (isDailyDimona) {
          const checkInOutStillSelected = checkInOutFeature && next.includes(checkInOutFeature.id);
          if (!checkInOutStillSelected) {
            next = removeDependency(next, prev, dimonaFeature, false);
          }
        }
        return next;
      }
      let next = isSsaFeature ? [...prev.filter((id) => !ssaFeatureIds.includes(id)), featureId] : [...prev, featureId];
      if (isCheckInOut) {
        next = addDependency(next, attributesFeature, true);
      }
      if (isDailyDimona) {
        next = addDependency(next, dimonaFeature, false);
      }
      return next;
    });
  };

  const handleSelectPack = (packId: number) => {
    setSelectedPackId(packId);
    const pack = packs.find((p) => p.id === packId);
    if (pack?.name !== 'custom') {
      setBasePackId(null);
      const newPackFeatureIds = pack ? pack.features.map((f) => f.id) : [];
      const packHasSSA = pack?.features.some((f) => f.name === 'ssa') ?? false;
      setSelectedExtraFeatureIds((prev) => {
        let next = prev.filter((id) => !newPackFeatureIds.includes(id));
        if (!packHasSSA) {
          next = next.filter((id) => !ssaFeatureIds.includes(id));
        }
        return next;
      });
    }
  };

  const handleBasePackChange = (packId: number | null) => {
    setBasePackId(packId);
    if (packId != null) {
      const basePack = packs.find((p) => p.id === packId);
      if (basePack) {
        setSelectedExtraFeatureIds(basePack.features.map((f) => f.id));
      }
    }
  };

  const setFeatureCustomPrice = (featureId: number, priceEur: number | null) => {
    setCustomFeaturePrices((prev) => {
      const next = { ...prev };
      if (priceEur == null) {
        delete next[featureId];
      } else {
        next[featureId] = Math.round(priceEur * 100);
      }
      return next;
    });
  };

  const setFeatureQuantity = (featureId: number, qty: number | null) => {
    setCustomFeatureQuantities((prev) => {
      const next = { ...prev };
      if (qty == null || qty <= 0) {
        delete next[featureId];
      } else {
        next[featureId] = qty;
      }
      return next;
    });
  };

  const invoiceColumns: ColumnsType<AccountInvoice> = [
    { title: 'Date', dataIndex: 'date', key: 'date' },
    {
      title: 'Montant (HTVA)',
      dataIndex: 'totalFormatted',
      key: 'totalFormatted',
    },
    {
      title: 'PDF',
      key: 'invoicePdfUrl',
      render: (_: unknown, record: AccountInvoice) =>
        record.invoicePdfUrl ? (
          <a href={record.invoicePdfUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            Ouvrir
          </a>
        ) : (
          '—'
        ),
    },
  ];

  /** Boosters and integrations can be added to any selected pack — never unavailable. */
  const isBoosterGroup = (group: string | undefined) =>
    group === 'boosters' || group === 'integrations' || group === 'ssa';

  const packFeatureIds = selectedPack ? selectedPack.features.map((f) => f.id) : [];
  const packFeaturesFirst = selectedPack ? selectedPack.features : [];
  const restFeatures = features.filter((f) => !packFeatureIds.includes(f.id));
  const restBooster = restFeatures.filter((f) => isBoosterGroup(f.group));
  const restNonBooster = restFeatures.filter((f) => !isBoosterGroup(f.group));
  const allFeaturesOrdered = selectedPack ? [...packFeaturesFirst, ...restBooster, ...restNonBooster] : [];

  const GROUP_ORDER = ['boosters', 'ssa', 'integrations', 'planning', 'users', 'clockings', 'reports', 'support'];
  const featuresByGroup = React.useMemo(() => {
    const map: Record<string, Feature[]> = {};
    for (const f of allFeaturesOrdered) {
      const key = f.group || 'other';
      if (!map[key]) map[key] = [];
      map[key].push(f);
    }
    return map;
  }, [allFeaturesOrdered]);
  const groupKeys = React.useMemo(() => {
    const hiddenGroups = ['ssa', 'training'];
    if (isOutsource) hiddenGroups.push('boosters', 'integrations');
    const keys = Object.keys(featuresByGroup).filter((k) => {
      if (hiddenGroups.includes(k)) return k === 'ssa' ? hasSSA : false;
      if (isOutsource && (k === 'boosters' || k === 'integrations')) return false;
      return true;
    });
    return keys.sort((a, b) => {
      const i = GROUP_ORDER.indexOf(a);
      const j = GROUP_ORDER.indexOf(b);
      if (i !== -1 && j !== -1) return i - j;
      if (i !== -1) return -1;
      if (j !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [featuresByGroup]);

  /** First pack (in packs order) that contains this feature — for "X requis" on unavailable features. Si custom → pas de "requis", feature sélectionnable. */
  const getFirstPackNameForFeature = useCallback(
    (featureId: number): string | null => {
      const pack = packs.find((p) => p.features.some((f) => f.id === featureId));
      return pack ? pack.name : null;
    },
    [packs],
  );

  const isYearlyCurrent = invoicesData?.subscriptionBillingPeriod === 'yearly';
  /** Used for "Prix actuel" column: show yearly total with 15% + monthly equiv when client is yearly or user selected yearly */
  const isYearlyForPrixActuel = isYearlyCurrent || billingPeriod === 'yearly';

  const oldPriceCentimes = currentPricing?.oldTotalCentimes ?? preview?.oldPriceCentimes ?? null;
  const priceDiffPercent =
    oldPriceCentimes != null && oldPriceCentimes > 0 && preview?.newPriceCentimes != null
      ? Math.round(((preview.newPriceCentimes - oldPriceCentimes) / oldPriceCentimes) * 1000) / 10
      : null;

  return (
    <>
      <FullScreenModalStyles />
      <ModalUsageAnalytics
        visible={usageAnalyticsVisible}
        onClose={() => setUsageAnalyticsVisible(false)}
        accountId={accountId}
        accountName={accountName}
        preloadedData={usageAnalyticsWithAi}
        loadingUsageAnalytics={loadingUsageAnalytics}
        onSuggestionRegenerated={(data) => {
          setSuggestedPricing(data);
          initialSuggestionPrefillDoneRef.current = false;
        }}
      />
      <ModalOfferCreated
        visible={offerCreatedModalOpen}
        offer={createdOffer}
        onClose={() => setOfferCreatedModalOpen(false)}
      />
      <Modal
        className="modal-pricing-fullscreen"
        wrapClassName="modal-pricing-fullscreen-wrap"
        title={
          <HeaderRow>
            <ModalTitle>
              {editOfferId
                ? "Modifier l'offre"
                : simulatorMode
                ? 'Pricing simulator'
                : setupMode
                ? 'Setup pricing'
                : currentPricing?.onNewPricing
                ? 'Modifier le nouveau pricing'
                : 'Passer au nouveau pricing'}
              {!simulatorMode && !editOfferId && <> — {accountName}</>}
            </ModalTitle>
            <HeaderActions>
              {simulatorMode && (
                <Select
                  showSearch
                  allowClear
                  loading={simulatorLoadingAccounts}
                  placeholder="Rechercher un compte..."
                  style={{ width: 350 }}
                  value={
                    simulatorSelectedAccount
                      ? `${simulatorSelectedAccount.accountId}/${simulatorSelectedAccount.departmentId}`
                      : undefined
                  }
                  onChange={(value) => {
                    if (!value) {
                      setSimulatorSelectedAccount(null);
                      return;
                    }
                    const [accId, deptId] = value.split('/');
                    const account = simulatorAccounts.find(
                      (a) => String(a.accountId) === accId && String(a.departmentId) === deptId,
                    );
                    setSimulatorSelectedAccount(account ?? null);
                  }}
                  filterOption={(input, option) =>
                    String(option?.children ?? '')
                      .toLowerCase()
                      .includes(input.toLowerCase())
                  }
                >
                  {simulatorAccounts.map((a) => (
                    <Select.Option key={`${a.accountId}/${a.departmentId}`} value={`${a.accountId}/${a.departmentId}`}>
                      {a.accountId} — {a.accountName} ({a.departmentName})
                    </Select.Option>
                  ))}
                </Select>
              )}
              {departmentId && !simulatorMode && (
                <ImpersonateButton accountId={accountId} departmentId={departmentId} />
              )}
              {accountId !== 'new' && (
                <Button type="default" onClick={() => setUsageAnalyticsVisible(true)}>
                  Usage analytics
                </Button>
              )}
            </HeaderActions>
          </HeaderRow>
        }
        visible={visible}
        onCancel={handleClose}
        width="100%"
        destroyOnClose
        style={{ top: 0, maxWidth: '100%', paddingBottom: 0 }}
        bodyStyle={{ height: 'calc(100vh - 110px)', overflow: 'hidden' }}
        footer={
          simulatorMode || editOfferId ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ flex: 1, fontSize: 12, color: '#8c8c8c', textAlign: 'left' }}>
                {editOfferId && offerExpiresAt ? renderExpiryNotice(offerExpiresAt, offerStatus) : ''}
              </span>
              <Button onClick={handleClose} style={{ marginRight: 8 }}>
                Annuler
              </Button>
              <span style={{ position: 'relative', display: 'inline-block' }}>
                {pdfLangOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      right: 0,
                      marginBottom: 4,
                      background: '#fff',
                      borderRadius: 6,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                      border: '1px solid #e8e8e8',
                      overflow: 'hidden',
                      zIndex: 9999,
                    }}
                  >
                    {[
                      { key: 'fr', label: 'Français' },
                      { key: 'en', label: 'English' },
                      { key: 'nl', label: 'Nederlands' },
                      { key: 'es', label: 'Español' },
                    ].map((lang) => (
                      <div
                        key={lang.key}
                        onClick={() => {
                          setPdfLangOpen(false);
                          handleCreateOffer(lang.key);
                        }}
                        style={{ padding: '8px 20px', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: 13 }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f5f5f5')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                      >
                        {lang.label}
                      </div>
                    ))}
                  </div>
                )}
                <Button
                  type="primary"
                  loading={submitting}
                  disabled={!selectedPackId}
                  onClick={() => setPdfLangOpen(!pdfLangOpen)}
                >
                  {editOfferId ? 'Enregistrer ▾' : "Créer l'offre ▾"}
                </Button>
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <div>
                {!setupMode && accountId !== 'new' && !currentPricing?.onNewPricing && (
                  <Popconfirm
                    title="Skip le passage de ce compte ?"
                    description="Le compte sera mis de côté (fin de liste). Aucun email ne partira."
                    okText="Skip"
                    cancelText="Annuler"
                    okButtonProps={{ danger: true }}
                    onConfirm={handleSkip}
                  >
                    <Button danger loading={skipping}>
                      Skip le passage
                    </Button>
                  </Popconfirm>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button onClick={handleClose}>Annuler</Button>
                {accountId !== 'new' && (
                  <Button
                    onClick={() => {
                      if (!selectedPackId) {
                        message.warning('Choisissez un pack');
                        return;
                      }
                      setScheduleDateModalVisible(true);
                    }}
                    disabled={!selectedPackId}
                    loading={submitting}
                  >
                    Planifier le passage
                  </Button>
                )}
                <Button type="primary" onClick={handleOk} loading={submitting} disabled={!selectedPackId}>
                  {setupMode
                    ? 'Mettre à jour'
                    : currentPricing?.onNewPricing
                    ? 'Mettre à jour'
                    : 'Confirmer le passage'}
                </Button>
              </div>
            </div>
          )
        }
      >
        <div style={{ height: '100%', minHeight: 0 }}>
          <TwoColLayout>
            <LeftCol>
              <Section>
                <SectionLabel>Choisir un pack</SectionLabel>
                {loadingPacks ? (
                  <Spin size="small">
                    <div style={{ minHeight: 80 }} />
                  </Spin>
                ) : (
                  <PackGrid>
                    {packs
                      .filter((p) => !(simulatorMode && p.name === 'custom'))
                      .map((pack) => {
                        const isSelected = selectedPackId === pack.id;
                        return (
                          <PackCard key={pack.id} $selected={isSelected} onClick={() => handleSelectPack(pack.id)}>
                            <PackCardTitle>{pack.name}</PackCardTitle>
                            <PackCardPrice>
                              {pack.priceFormatted != null ? `${pack.priceFormatted} /mois` : 'Sur devis'}
                            </PackCardPrice>
                          </PackCard>
                        );
                      })}
                  </PackGrid>
                )}
              </Section>

              {!isOutsource && (
                <Section>
                  <SectionLabel>Facturé en</SectionLabel>
                  <BillingPeriodRow>
                    <BillingPeriodButton
                      $selected={billingPeriod === 'monthly'}
                      onClick={() => setBillingPeriod('monthly')}
                    >
                      Mensuel
                    </BillingPeriodButton>
                    <BillingPeriodButton
                      $selected={billingPeriod === 'yearly'}
                      onClick={() => setBillingPeriod('yearly')}
                    >
                      Annuel
                    </BillingPeriodButton>
                  </BillingPeriodRow>
                </Section>
              )}

              {(simulatorMode || editOfferId) && (
                <Section>
                  <OnboardingCard>
                    <OnboardingCardHeader>
                      <OnboardingCardTitle>🚀 Onboarding</OnboardingCardTitle>
                      <OnboardingCardMeta>facturé en one-shot</OnboardingCardMeta>
                    </OnboardingCardHeader>
                    <OnboardingFieldsRow>
                      <OnboardingField>
                        <OnboardingFieldLabel>Pack d'onboarding</OnboardingFieldLabel>
                        <Select
                          value={onboardingPack ?? undefined}
                          onChange={(value) => {
                            setOnboardingPrice(null);
                            if (!value) {
                              setOnboardingPack(null);
                              return;
                            }
                            setOnboardingPack(value);
                          }}
                          allowClear
                          showSearch
                          optionFilterProp="children"
                          placeholder="Choisir un pack…"
                          style={{ width: '100%' }}
                        >
                          {quoteItemOptions.map((option: any) => (
                            <Select.Option key={`${option.id}.${option.price}`} value={option.description}>
                              {option.description}
                            </Select.Option>
                          ))}
                        </Select>
                      </OnboardingField>
                      <OnboardingField>
                        <OnboardingFieldLabel>Montant (€ HTVA)</OnboardingFieldLabel>
                        <InputNumber
                          min={0}
                          step={1}
                          placeholder="ex. 690,00"
                          value={onboardingPrice ?? undefined}
                          onChange={(v) => setOnboardingPrice(v ?? null)}
                          disabled={!onboardingPack}
                          style={{ width: '100%' }}
                        />
                      </OnboardingField>
                    </OnboardingFieldsRow>
                  </OnboardingCard>
                </Section>
              )}

              {selectedPack && (
                <>
                  {isCustomPack && (
                    <Section>
                      <SectionLabel>Pack de base (pré-sélection des features)</SectionLabel>
                      <Select
                        placeholder="Choisir un pack de base…"
                        allowClear
                        value={basePackId ?? undefined}
                        onChange={(v) => handleBasePackChange(v ?? null)}
                        style={{ width: '100%', maxWidth: 280 }}
                        options={packs
                          .filter((p) => p.name !== 'custom')
                          .map((p) => ({
                            label: `${p.name} ${p.priceFormatted != null ? `— ${p.priceFormatted}/mois` : ''}`,
                            value: p.id,
                          }))}
                      />
                    </Section>
                  )}
                  {allFeaturesOrdered.length > 0 && (
                    <Section>
                      <SectionLabel>Features par groupe</SectionLabel>
                      <Collapse
                        defaultActiveKey={groupKeys.filter((k) => k === 'boosters')}
                        style={{ marginBottom: 0 }}
                      >
                        {groupKeys.map((groupKey) => {
                          const groupFeatures = featuresByGroup[groupKey] ?? [];
                          const groupLabel =
                            groupKey === 'other' ? 'Autres' : groupKey.charAt(0).toUpperCase() + groupKey.slice(1);
                          return (
                            <Collapse.Panel key={groupKey} header={groupLabel}>
                              <FeatureGrid>
                                {groupFeatures.map((f) => {
                                  const isInPack = packFeatureIds.includes(f.id);
                                  const requiredPackName = getFirstPackNameForFeature(f.id);
                                  const isSsaGroup = f.group === 'ssa';
                                  const ssaUnavailable = isSsaGroup && !hasSSA && !isCustomPack;
                                  const isUnavailable =
                                    ssaUnavailable ||
                                    (!isCustomPack &&
                                      !isInPack &&
                                      !isBoosterGroup(f.group) &&
                                      requiredPackName !== 'custom');
                                  const isSelected = isInPack || selectedExtraFeatureIds.includes(f.id);
                                  const isClickable =
                                    !ssaUnavailable && (isInPack || isBoosterGroup(f.group) || !isUnavailable);
                                  return (
                                    <FeatureCard
                                      key={f.id}
                                      $selected={isSelected}
                                      $locked={isInPack}
                                      $disabled={!isClickable}
                                      $requiredOtherPack={isUnavailable}
                                      onClick={() => isClickable && !isInPack && toggleExtraFeature(f.id)}
                                    >
                                      {isInPack && <FeatureCardBadgeInclus>inclus</FeatureCardBadgeInclus>}
                                      <FeatureCardName>
                                        {f.name}
                                        {!isCustomPack && isUnavailable && (
                                          <Tag color={ssaUnavailable ? 'red' : 'default'}>
                                            {ssaUnavailable ? 'Standard' : requiredPackName} requis
                                          </Tag>
                                        )}
                                        {f.group === 'boosters' && !isUnavailable && (
                                          <Badge $color="blue">booster</Badge>
                                        )}
                                      </FeatureCardName>
                                      <FeatureCardMeta>
                                        <span>{f.priceFormatted}/mois</span>
                                        {isBoosterGroup(f.group) && isSelected && (
                                          <FeatureCardCustomPrice>
                                            <InputNumber
                                              size="small"
                                              min={0}
                                              step={0.5}
                                              placeholder="Prix €"
                                              value={
                                                customFeaturePrices[f.id] != null
                                                  ? customFeaturePrices[f.id] / 100
                                                  : undefined
                                              }
                                              onChange={(v) => setFeatureCustomPrice(f.id, v ?? null)}
                                              style={{ width: '100%' }}
                                              addonAfter="€"
                                              onClick={(e) => e.stopPropagation()}
                                            />
                                          </FeatureCardCustomPrice>
                                        )}
                                        {f.slug === 'point-of-sale' && isSelected && (
                                          <FeatureCardCustomPrice
                                            onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                            onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
                                          >
                                            <InputNumber
                                              size="small"
                                              min={1}
                                              step={1}
                                              placeholder="Qty"
                                              value={customFeatureQuantities[f.id] ?? undefined}
                                              onChange={(v) => setFeatureQuantity(f.id, v ?? null)}
                                              style={{ width: '100%' }}
                                              addonAfter="POS"
                                            />
                                          </FeatureCardCustomPrice>
                                        )}
                                        {f.slug === 'point-of-sale' && isSelected && (
                                          <FeatureCardCustomPrice
                                            onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                            onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
                                          >
                                            <Select
                                              size="small"
                                              placeholder="Quota sur…"
                                              value={posQuotaScope ?? undefined}
                                              onChange={(v) => setPosQuotaScope(v as 'sections' | 'departments')}
                                              style={{ width: '100%' }}
                                              options={[
                                                { label: 'Sections', value: 'sections' },
                                                { label: 'Departments', value: 'departments' },
                                              ]}
                                            />
                                          </FeatureCardCustomPrice>
                                        )}
                                      </FeatureCardMeta>
                                    </FeatureCard>
                                  );
                                })}
                              </FeatureGrid>
                            </Collapse.Panel>
                          );
                        })}
                      </Collapse>
                    </Section>
                  )}
                </>
              )}
            </LeftCol>

            <RightCol>
              {(loadingCurrentPricing ||
                loadingPreview ||
                preview ||
                selectedPackId ||
                (currentPricing && Array.isArray(currentPricing.oldDetail))) && (
                <Section className="price-summary">
                  <PriceComparison>
                    {accountId !== 'new' && (
                      <PriceColumn $variant="old">
                        <Spin spinning={loadingCurrentPricing}>
                          <PriceColumnHeader>
                            <span>Prix actuel</span>
                            <BadgeGroup>
                              <Badge>HTVA</Badge>
                              <Badge $color={isYearlyForPrixActuel ? 'red' : 'default'}>
                                {isYearlyForPrixActuel ? 'Annuel 15%' : 'Mensuel'}
                              </Badge>
                            </BadgeGroup>
                          </PriceColumnHeader>
                          {loadingCurrentPricing && !currentPricing ? (
                            <MutedText style={{ padding: 16 }}>Chargement du prix actuel…</MutedText>
                          ) : setupMode &&
                            !currentPricing?.totalFormatted &&
                            (!currentPricing?.oldDetail || currentPricing.oldDetail.length === 0) ? (
                            <PriceAmount>—</PriceAmount>
                          ) : currentPricing?.onNewPricing &&
                            currentPricing.packs &&
                            currentPricing.packs.length > 0 ? (
                            <>
                              <PriceAmount>
                                {currentPricing.totalCentimes != null &&
                                currentPricing.totalCentimes > 0 &&
                                isYearlyForPrixActuel
                                  ? (() => {
                                      const monthlyEur = currentPricing.totalCentimes / 100;
                                      const yearlyEur = monthlyEur * 12 * 0.85;
                                      const monthlyEquiv = yearlyEur / 12;
                                      return `${yearlyEur.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} € — ${monthlyEquiv.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} €/mois`;
                                    })()
                                  : currentPricing.totalFormatted ?? '—'}
                              </PriceAmount>
                              {(() => {
                                const included = currentPricing.includedUsers ?? 20;
                                const extraUsersOpt = currentPricing.options?.find(
                                  (o) => o.featureName?.toLowerCase() === 'extra-users',
                                );
                                const totalUsers = extraUsersOpt?.totalUsers ?? included;
                                const extraUsers = Math.max(0, totalUsers - included);
                                return (
                                  <PriceUsersSummary>
                                    {totalUsers} users disponibles{' '}
                                    <em>
                                      ({included} inclus + {extraUsers} extra users)
                                    </em>
                                  </PriceUsersSummary>
                                );
                              })()}
                              <PriceDetailList>
                                <li>
                                  Pack {currentPricing.packs[0].packName} — {currentPricing.packs[0].priceFormatted} (
                                  {currentPricing.includedUsers ?? 20} users inclus)
                                </li>
                                {(() => {
                                  const packFeatureNames = new Set([
                                    ...((currentPricing.packs[0] as any).paidFeatures ?? []).map((f: any) => f.name),
                                    ...((currentPricing.packs[0] as any).freeFeatures ?? []).map((f: any) => f.name),
                                  ]);
                                  return currentPricing.options
                                    ?.filter(
                                      (o) =>
                                        (o.group === 'boosters' || o.group === 'integrations') &&
                                        o.featureName.toLowerCase() !== 'extra-users' &&
                                        !packFeatureNames.has(o.featureName),
                                    )
                                    .map((o) => (
                                      <li key={o.featureName}>
                                        {o.featureName} — {o.totalFormatted}
                                      </li>
                                    ));
                                })()}
                                {(() => {
                                  const extraUsersOpt = currentPricing.options?.find(
                                    (o) => o.featureName?.toLowerCase() === 'extra-users',
                                  );
                                  if (!extraUsersOpt || !extraUsersOpt.quantity) return null;
                                  const extraUsers = extraUsersOpt.quantity * 10;
                                  return (
                                    <li>
                                      {extraUsers} extra users ({extraUsersOpt.quantity} pack
                                      {extraUsersOpt.quantity > 1 ? 's' : ''} de 10 users ×{' '}
                                      {extraUsersOpt.priceFormatted}) — {extraUsersOpt.totalFormatted}
                                    </li>
                                  );
                                })()}
                                {(() => {
                                  const paidFeatures = (currentPricing.packs[0] as any).paidFeatures || [];
                                  const freeFeatures = (currentPricing.packs[0] as any).freeFeatures || [];
                                  const allIncluded = [...paidFeatures, ...freeFeatures];
                                  if (allIncluded.length === 0) return null;
                                  return (
                                    <li style={{ listStyle: 'none', marginLeft: -24, marginTop: 4 }}>
                                      <FeaturesCollapseWrap>
                                        <Collapse defaultActiveKey={[]}>
                                          <Collapse.Panel
                                            key="features-old"
                                            header={`Features incluses (${allIncluded.length})`}
                                          >
                                            <PriceDetailList style={{ marginBottom: 0 }}>
                                              {allIncluded.map((f: any) => (
                                                <li key={f.name}>{f.title || f.name}</li>
                                              ))}
                                            </PriceDetailList>
                                          </Collapse.Panel>
                                        </Collapse>
                                      </FeaturesCollapseWrap>
                                    </li>
                                  );
                                })()}
                              </PriceDetailList>
                            </>
                          ) : (
                            <>
                              <PriceAmount>
                                {isYearlyForPrixActuel && currentPricing?.oldTotalCentimes != null
                                  ? (() => {
                                      const yearlyEur = currentPricing.oldTotalCentimes / 100;
                                      const monthlyEquiv = yearlyEur / 12;
                                      return `${yearlyEur.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} € — ${monthlyEquiv.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} €/mois`;
                                    })()
                                  : isYearlyForPrixActuel &&
                                    currentPricing?.totalCentimes != null &&
                                    currentPricing.totalCentimes > 0
                                  ? (() => {
                                      const monthlyEur = currentPricing.totalCentimes / 100;
                                      const yearlyEur = monthlyEur * 12 * 0.85;
                                      const monthlyEquiv = yearlyEur / 12;
                                      return `${yearlyEur.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} € — ${monthlyEquiv.toLocaleString('fr-BE', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })} €/mois`;
                                    })()
                                  : currentPricing?.totalFormatted ?? '—'}
                              </PriceAmount>
                              {(() => {
                                const oldDetailList = currentPricing?.oldDetail ?? [];
                                const oldExtraOpt = currentPricing?.options?.find(
                                  (o) => o.featureName?.toLowerCase() === 'extra-users',
                                );
                                const includedUsersFromApi = currentPricing?.includedUsers ?? 10;
                                const rawTotal = oldExtraOpt?.totalUsers ?? currentPricing?.totalUsers ?? null;
                                if (rawTotal != null) {
                                  const extra = Math.max(0, rawTotal - includedUsersFromApi);
                                  const oldTotal = includedUsersFromApi + extra;
                                  return (
                                    <PriceUsersSummary>
                                      {oldTotal} users disponible{' '}
                                      <em>
                                        ({includedUsersFromApi} inclus
                                        {extra > 0 ? ` + ${extra} extra users` : ''})
                                      </em>
                                    </PriceUsersSummary>
                                  );
                                }
                                let includedFromDetail: number | null = null;
                                let extraFromDetail: number | null = null;
                                for (const d of oldDetailList) {
                                  const desc = d.description ?? '';
                                  const utilisateursMatch = desc.match(/(\d+)\s*utilisateurs?/i);
                                  if (utilisateursMatch && includedFromDetail == null) {
                                    includedFromDetail = parseInt(utilisateursMatch[1], 10);
                                  }
                                  const usersPackageMatch = desc.match(/\+\s*(\d+)\s*users?\s*package/i);
                                  if (usersPackageMatch) {
                                    extraFromDetail = parseInt(usersPackageMatch[1], 10);
                                  }
                                }
                                if (includedFromDetail != null) {
                                  const extra = extraFromDetail ?? 0;
                                  const total = includedFromDetail + extra;
                                  return (
                                    <PriceUsersSummary>
                                      {total} users disponibles{' '}
                                      <em>
                                        ({includedFromDetail} inclus
                                        {extra > 0 ? ` + ${extra} extra users` : ''})
                                      </em>
                                    </PriceUsersSummary>
                                  );
                                }
                                return null;
                              })()}
                              {(currentPricing?.oldDetail ?? []).length > 0 && (
                                <PriceDetailList>
                                  {(currentPricing?.oldDetail ?? []).map((d, i) => (
                                    <li key={i}>
                                      {d.description} — {d.amountFormatted}
                                    </li>
                                  ))}
                                </PriceDetailList>
                              )}
                              {(currentPricing?.oldDetail ?? []).length > 0 &&
                                (currentPricing?.paidAppsNotInPricing ?? []).length > 0 && (
                                  <Divider style={{ margin: '12px 0' }} />
                                )}
                              {(currentPricing?.paidAppsNotInPricing ?? []).length > 0 && (
                                <div
                                  style={{
                                    backgroundColor: colors.redLight,
                                    borderRadius: 8,
                                    padding: 5,
                                  }}
                                >
                                  <PriceDetailList>
                                    <h5>Apps actives mais non payées par le client!</h5>
                                    {(currentPricing?.paidAppsNotInPricing ?? []).map((app, i) => (
                                      <li key={i}>
                                        {app.name} — {app.priceFormatted}
                                      </li>
                                    ))}
                                  </PriceDetailList>
                                </div>
                              )}
                            </>
                          )}
                        </Spin>
                      </PriceColumn>
                    )}
                    <PriceColumn $variant="new">
                      <Spin spinning={loadingPreview}>
                        {loadingPreview && !preview ? (
                          <MutedText style={{ padding: 16 }}>Chargement du nouveau prix…</MutedText>
                        ) : !preview || preview.hasNewPricingPreview === false || !preview.newBreakdown ? (
                          <MutedText style={{ padding: 16 }}>
                            Aucune suggestion disponible. Lancez la commande accounting:suggest-packs pour ce compte.
                          </MutedText>
                        ) : (
                          <>
                            <PriceColumnHeader>
                              <span>Nouveau prix</span>
                              <BadgeGroup>
                                <Badge $color="green">HTVA</Badge>
                                <Badge $color={billingPeriod === 'yearly' ? 'red' : 'default'}>
                                  {billingPeriod === 'yearly' ? 'Annuel 15%' : 'Mensuel'}
                                </Badge>
                                {priceDiffPercent != null && (
                                  <span
                                    style={{
                                      marginLeft: 8,
                                      color:
                                        priceDiffPercent > 0 ? '#389e0d' : priceDiffPercent < 0 ? '#cf1322' : '#595959',
                                      fontWeight: 600,
                                      fontSize: 13,
                                    }}
                                  >
                                    {priceDiffPercent > 0 ? (
                                      <ArrowUpOutlined />
                                    ) : priceDiffPercent < 0 ? (
                                      <ArrowDownOutlined />
                                    ) : null}
                                    {priceDiffPercent > 0 ? '+' : ''}
                                    {priceDiffPercent} %
                                  </span>
                                )}
                              </BadgeGroup>
                            </PriceColumnHeader>
                            <PriceAmount $highlight>
                              {preview ? (
                                <>
                                  {(customPackPrice != null && customPackPrice > 0) ||
                                  (effectiveTotalUsers != null && effectiveTotalUsers > includedUsersCount) ? (
                                    preview.newPriceBaseFormatted != null && preview.newPriceBaseFormatted !== '' ? (
                                      <>
                                        <PriceBaseStruck>
                                          {billingPeriod === 'yearly' &&
                                          preview.newPriceBaseYearlyFormatted &&
                                          preview.newPriceBaseMonthlyEquivalentFormatted
                                            ? `${preview.newPriceBaseYearlyFormatted} — ${preview.newPriceBaseMonthlyEquivalentFormatted}`
                                            : billingPeriod === 'yearly' && preview.newPriceBaseYearlyFormatted
                                            ? preview.newPriceBaseYearlyFormatted
                                            : preview.newPriceBaseFormatted}
                                        </PriceBaseStruck>
                                        <PriceFinal>
                                          {billingPeriod === 'yearly' &&
                                          preview.newPriceYearlyFormatted &&
                                          preview.newPriceMonthlyEquivalentFormatted
                                            ? `${preview.newPriceYearlyFormatted} — ${preview.newPriceMonthlyEquivalentFormatted}`
                                            : billingPeriod === 'yearly' && preview.newPriceYearlyFormatted
                                            ? preview.newPriceYearlyFormatted
                                            : preview.newPriceFormatted}
                                        </PriceFinal>
                                      </>
                                    ) : billingPeriod === 'yearly' &&
                                      preview.newPriceYearlyFormatted &&
                                      preview.newPriceMonthlyEquivalentFormatted ? (
                                      `${preview.newPriceYearlyFormatted} — ${preview.newPriceMonthlyEquivalentFormatted}`
                                    ) : billingPeriod === 'yearly' && preview.newPriceYearlyFormatted ? (
                                      preview.newPriceYearlyFormatted
                                    ) : (
                                      preview.newPriceFormatted
                                    )
                                  ) : billingPeriod === 'yearly' &&
                                    preview.newPriceYearlyFormatted &&
                                    preview.newPriceMonthlyEquivalentFormatted ? (
                                    `${preview.newPriceYearlyFormatted} — ${preview.newPriceMonthlyEquivalentFormatted}`
                                  ) : billingPeriod === 'yearly' && preview.newPriceYearlyFormatted ? (
                                    preview.newPriceYearlyFormatted
                                  ) : (
                                    preview.newPriceFormatted
                                  )}
                                </>
                              ) : (
                                '—'
                              )}
                            </PriceAmount>
                            {preview?.newBreakdown?.extraUsersPacks ? (
                              <PriceUsersSummary>
                                {(() => {
                                  const inc = includedUsersCount;
                                  const { extraUsers, quantity } = preview.newBreakdown.extraUsersPacks;
                                  const total = inc + extraUsers;
                                  return (
                                    <>
                                      {total} users disponibles{' '}
                                      <em>
                                        ({inc} inclus + {extraUsers} extra users)
                                      </em>
                                    </>
                                  );
                                })()}
                              </PriceUsersSummary>
                            ) : preview ? (
                              <PriceUsersSummary>
                                {includedUsersCount} users disponibles <em>({includedUsersCount} inclus)</em>
                              </PriceUsersSummary>
                            ) : null}
                            <PriceDetailList>
                              {preview ? (
                                <>
                                  <li>
                                    Pack {preview.newBreakdown.pack.name} — {preview.newBreakdown.pack.priceFormatted} (
                                    {includedUsersCount} users inclus)
                                  </li>
                                  {(() => {
                                    const packFeatureIds = new Set(preview.newBreakdown.packFeatures.map((f) => f.id));
                                    const extraFeatures = preview.newBreakdown.extraFeatures.filter(
                                      (f) => !packFeatureIds.has(f.id) && !hiddenFeatureIds.includes(f.id),
                                    );
                                    const includedFeatures = preview.newBreakdown.packFeatures.filter(
                                      (f) => !hiddenFeatureIds.includes(f.id),
                                    );
                                    return (
                                      <>
                                        {extraFeatures.map((f: any) => (
                                          <li key={f.id}>
                                            {f.name}
                                            {f.quantity > 1 ? ` × ${f.quantity}` : ''} —{' '}
                                            {f.linePriceFormatted ?? f.priceFormatted}
                                          </li>
                                        ))}
                                        {preview.newBreakdown.extraUsersPacks && (
                                          <li>
                                            {preview.newBreakdown.extraUsersPacks.extraUsers} extra users (
                                            {preview.newBreakdown.extraUsersPacks.quantity} pack
                                            {preview.newBreakdown.extraUsersPacks.quantity > 1 ? 's' : ''} de 10 users ×{' '}
                                            {preview.newBreakdown.extraUsersPacks.pricePerPackFormatted}) —{' '}
                                            {preview.newBreakdown.extraUsersPacks.totalFormatted}
                                          </li>
                                        )}
                                        {includedFeatures.length > 0 && (
                                          <li style={{ listStyle: 'none', marginLeft: -24, marginTop: 4 }}>
                                            <FeaturesCollapseWrap>
                                              <Collapse defaultActiveKey={[]}>
                                                <Collapse.Panel
                                                  key="features"
                                                  header={`Features incluses (${includedFeatures.length})`}
                                                >
                                                  <PriceDetailList style={{ marginBottom: 0 }}>
                                                    {includedFeatures.map((f) => (
                                                      <li key={f.id}>{f.name}</li>
                                                    ))}
                                                  </PriceDetailList>
                                                </Collapse.Panel>
                                              </Collapse>
                                            </FeaturesCollapseWrap>
                                          </li>
                                        )}
                                      </>
                                    );
                                  })()}
                                </>
                              ) : null}
                            </PriceDetailList>
                          </>
                        )}
                      </Spin>
                    </PriceColumn>
                  </PriceComparison>
                  {(simulatorMode || editOfferId) && onboardingPack && onboardingPrice != null && onboardingPrice > 0 && (
                    <OnboardingSummaryCard>
                      <OnboardingSummaryHeader>
                        <OnboardingSummaryTitle>🚀 Frais d'onboarding</OnboardingSummaryTitle>
                        <OnboardingBadgeGroup>
                          <OnboardingBadge>HTVA</OnboardingBadge>
                          <OnboardingBadge>One-shot</OnboardingBadge>
                        </OnboardingBadgeGroup>
                      </OnboardingSummaryHeader>
                      <OnboardingSummaryAmount>
                        {Number(onboardingPrice).toLocaleString('fr-BE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{' '}
                        €<OnboardingSummaryUnit>/unique</OnboardingSummaryUnit>
                      </OnboardingSummaryAmount>
                      <OnboardingSummaryMeta>
                        Pack d'onboarding : <strong>{onboardingPack}</strong>
                      </OnboardingSummaryMeta>
                    </OnboardingSummaryCard>
                  )}
                </Section>
              )}

              {selectedPack && !isOutsource && (
                <Section>
                  <PricingOptionsRow>
                    <Section style={{ flex: 1, minWidth: 0 }}>
                      <SectionLabel>Prix personnalisé du pack (€/mois)</SectionLabel>
                      <ExtraUsersCard>
                        <InputNumber
                          min={0}
                          step={1}
                          placeholder="Montant en € (vide = prix catalogue)"
                          value={customPackPrice ?? undefined}
                          onChange={(v) => setCustomPackPrice(v ?? null)}
                          style={{ width: '100%', maxWidth: 140 }}
                        />
                      </ExtraUsersCard>
                    </Section>
                    <Section style={{ flex: 0.5, minWidth: 0 }}>
                      <SectionLabel>Users inclus</SectionLabel>
                      <ExtraUsersCard>
                        <InputNumber
                          min={1}
                          step={1}
                          value={includedUsersCount}
                          onChange={(v) => setIncludedUsersCount(v ?? 20)}
                          style={{ width: 100 }}
                        />
                      </ExtraUsersCard>
                    </Section>
                    <Section style={{ flex: 1, minWidth: 0 }}>
                      <SectionLabel>Nombre total d&apos;users ({includedUsersCount} inclus)</SectionLabel>
                      <ExtraUsersCard>
                        <ExtraUsersRow>
                          <InputNumber
                            min={includedUsersCount}
                            step={1}
                            placeholder="ex. 150"
                            value={totalUsers ?? undefined}
                            onChange={(v) => {
                              const clamped = v != null ? Math.max(includedUsersCount, v) : null;
                              setTotalUsers(clamped);
                              if (clamped != null) {
                                setExtraUsersPackQuantity(Math.max(0, Math.ceil((clamped - includedUsersCount) / 10)));
                              }
                            }}
                            style={{ width: 120 }}
                          />
                          <InputNumber
                            min={0}
                            step={0.1}
                            placeholder="3.5"
                            value={extraUsersPackPrice != null ? extraUsersPackPrice / 10 : undefined}
                            onChange={(v) => setExtraUsersPackPrice(v != null ? v * 10 : null)}
                            addonAfter="€/user"
                            style={{ width: 160 }}
                          />
                        </ExtraUsersRow>
                      </ExtraUsersCard>
                    </Section>
                  </PricingOptionsRow>
                </Section>
              )}

              {!simulatorMode && (
                <Section>
                  <SectionLabel>Factures recurring (HTVA)</SectionLabel>
                  <Spin spinning={loadingInvoices}>
                    {invoicesData && invoicesData.invoices.length > 0 ? (
                      <Table
                        size="small"
                        columns={invoiceColumns}
                        dataSource={invoicesData.invoices}
                        rowKey="id"
                        pagination={{ pageSize: 5 }}
                        scroll={{ x: 500 }}
                      />
                    ) : invoicesData && !loadingInvoices ? (
                      <MutedText>Aucune facture recurring</MutedText>
                    ) : null}
                  </Spin>
                </Section>
              )}
            </RightCol>
          </TwoColLayout>
        </div>
      </Modal>

      <Modal
        visible={scheduleDateModalVisible}
        title="Planifier le passage"
        onCancel={() => {
          setScheduleDateModalVisible(false);
          setScheduledDate(null);
          setScheduledSegment(null);
          setScheduledRecipients([]);
          setScheduledSendEmail(true);
          setScheduledCurrentRateOverride(null);
          currentRatePrefilledRef.current = false;
        }}
        onOk={handleScheduleConfirm}
        okText="Confirmer"
        confirmLoading={submitting}
        okButtonProps={{
          disabled:
            !scheduledDate ||
            (scheduledSendEmail && (!scheduledSegment || (scheduledRecipients.length === 0 && !accountEmail))),
        }}
        destroyOnClose
        width={640}
      >
        <ScheduleMigrationForm
          value={{
            date: scheduledDate,
            segment: scheduledSegment,
            recipients: scheduledRecipients,
            sendEmail: scheduledSendEmail,
            currentRateOverride: scheduledCurrentRateOverride,
          }}
          onChange={(next: ScheduleMigrationValue) => {
            setScheduledDate(next.date);
            setScheduledSegment(next.segment);
            setScheduledRecipients(next.recipients);
            setScheduledSendEmail(next.sendEmail);
            // Dès que l'utilisateur touche au champ, on considère qu'il a la main dessus (plus d'auto-préremplissage).
            if (next.currentRateOverride !== scheduledCurrentRateOverride) {
              currentRatePrefilledRef.current = true;
            }
            setScheduledCurrentRateOverride(next.currentRateOverride);
          }}
          defaultEmail={accountEmail}
        />
        {scheduledSendEmail && (
          <div style={{ marginTop: 16, borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#262626', marginBottom: 8 }}>Aperçu du mail J-30</div>
            {!scheduledSegment || !scheduledDate ? (
              <div style={{ fontSize: 12, color: '#8c8c8c' }}>
                Choisissez une date de bascule et un type de client pour afficher l'aperçu.
              </div>
            ) : emailPreviewLoading ? (
              <div style={{ textAlign: 'center', padding: 24 }}>
                <Spin size="small" />
              </div>
            ) : emailPreviewError ? (
              <div style={{ fontSize: 12, color: '#cf1322' }}>Impossible de générer l'aperçu du mail.</div>
            ) : emailPreviewHtml ? (
              <>
                {emailPreviewSubject && (
                  <div style={{ fontSize: 12, color: '#595959', marginBottom: 6 }}>
                    <strong>Objet :</strong> {emailPreviewSubject}
                  </div>
                )}
                <iframe
                  title="Aperçu du mail"
                  srcDoc={emailPreviewHtml}
                  sandbox=""
                  style={{
                    width: '100%',
                    height: 380,
                    border: '1px solid #f0f0f0',
                    borderRadius: 4,
                    background: '#fff',
                  }}
                />
              </>
            ) : null}
          </div>
        )}
      </Modal>
    </>
  );
};

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 16px;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ModalTitle = styled.span`
  font-size: 16px;
`;

const TwoColLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  align-items: stretch;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 25px;
  box-sizing: border-box;
`;

const ScrollCol = styled.div`
  min-width: 0;
  overflow-y: auto;
  min-height: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const LeftCol = styled(ScrollCol)``;

const RightCol = styled(ScrollCol)``;

const Section = styled.div`
  margin-bottom: 20px;
`;

const SectionLabel = styled.div`
  font-weight: 600;
  font-size: 13px;
  color: #262626;
  margin-bottom: 10px;
`;

const YearlyBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 16px;
  background: #e6f7ff;
  border: 1px solid #91d5ff;
  border-radius: 8px;
  font-size: 13px;
  color: #0050b3;
`;

const CurrentPricingBlock = styled.div`
  padding: 14px 16px;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  background: #fafafa;
`;

const CurrentPricingSubLabel = styled.div`
  font-weight: 600;
  font-size: 12px;
  color: #595959;
  margin-top: 10px;
  margin-bottom: 6px;
  &:first-child {
    margin-top: 0;
  }
`;

const CurrentPricingList = styled.ul`
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: #262626;
  line-height: 1.6;
  .nested {
    margin-top: 4px;
    padding-left: 16px;
    font-size: 12px;
    color: #595959;
  }
`;

const CurrentPricingTotal = styled.div`
  margin-top: 10px;
  font-size: 13px;
  color: #262626;
`;

const Badge = styled.span<{ $color?: 'green' | 'blue' | 'red' | 'default' }>`
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  background: ${(p) =>
    p.$color === 'green' ? '#f6ffed' : p.$color === 'blue' ? '#e6f7ff' : p.$color === 'red' ? '#fff2f0' : '#f0f0f0'};
  color: ${(p) =>
    p.$color === 'green' ? '#389e0d' : p.$color === 'blue' ? '#0958d9' : p.$color === 'red' ? '#cf1322' : '#595959'};
  border: 1px solid
    ${(p) =>
      p.$color === 'green' ? '#b7eb8f' : p.$color === 'blue' ? '#91d5ff' : p.$color === 'red' ? '#ffa39e' : '#d9d9d9'};
`;

const BadgeGroup = styled.span`
  display: inline-flex;
  gap: 6px;
`;

const FeaturesCollapseWrap = styled.div`
  .ant-collapse {
    border: none;
    background: transparent;
  }
  .ant-collapse-item {
    border-bottom: none !important;
  }
  .ant-collapse-item:last-child {
    border-bottom: none !important;
  }
  .ant-collapse-content {
    border-top: none;
  }
`;

const PackGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
`;

const PackCard = styled.div<{ $selected: boolean }>`
  padding: 14px 16px;
  border: 2px solid ${(p) => (p.$selected ? '#1890ff' : '#e8e8e8')};
  border-radius: 8px;
  background: ${(p) => (p.$selected ? '#e6f7ff' : '#fafafa')};
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover {
    border-color: ${(p) => (p.$selected ? '#1890ff' : '#bfbfbf')};
    background: ${(p) => (p.$selected ? '#e6f7ff' : '#f5f5f5')};
  }
`;

const PackCardTitle = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: #262626;
  margin-bottom: 4px;
`;

const PackCardPrice = styled.div`
  font-size: 13px;
  color: #595959;
`;

const PackCardFeatures = styled.div`
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed #d9d9d9;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .ant-tag {
    margin: 0;
    font-size: 11px;
  }
`;

const FeatureGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
`;

const FeatureCardBadgeInclus = styled.span`
  position: absolute;
  top: 4px;
  right: 6px;
  font-size: 9px;
  font-weight: 600;
  color: #1890ff;
  background: #e6f7ff;
  padding: 1px 5px;
  border-radius: 4px;
  line-height: 1.2;
`;

const FeatureCard = styled.div<{
  $selected: boolean;
  $locked?: boolean;
  $disabled?: boolean;
  $requiredOtherPack?: boolean;
}>`
  position: relative;
  padding: 10px 12px;
  padding-top: 20px;
  border: 2px solid
    ${(p) =>
      p.$requiredOtherPack
        ? '#ffccc7'
        : p.$disabled
        ? '#e8e8e8'
        : p.$selected
        ? p.$locked
          ? '#1890ff'
          : '#52c41a'
        : '#e8e8e8'};
  border-radius: 8px;
  background: ${(p) =>
    p.$requiredOtherPack
      ? '#fff2f0'
      : p.$disabled
      ? '#f5f5f5'
      : p.$selected
      ? p.$locked
        ? '#e6f7ff'
        : '#f6ffed'
      : '#fafafa'};
  cursor: ${(p) => (p.$locked || p.$disabled ? 'default' : 'pointer')};
  transition: border-color 0.2s, background 0.2s;
  ${(p) => p.$locked && !p.$disabled && 'opacity: 0.95;'}
  ${(p) => (p.$disabled || p.$requiredOtherPack) && 'opacity: 0.75;'}

  &:hover {
    border-color: ${(p) =>
      p.$requiredOtherPack
        ? '#ffccc7'
        : p.$disabled
        ? '#e8e8e8'
        : p.$locked
        ? p.$selected
          ? '#1890ff'
          : '#e8e8e8'
        : p.$selected
        ? '#52c41a'
        : '#bfbfbf'};
    background: ${(p) =>
      p.$requiredOtherPack
        ? '#fff2f0'
        : p.$disabled
        ? '#f5f5f5'
        : p.$locked
        ? p.$selected
          ? '#e6f7ff'
          : '#fafafa'
        : p.$selected
        ? '#f6ffed'
        : '#f5f5f5'};
  }
`;

const FeatureCardName = styled.div`
  font-weight: 500;
  font-size: 11px;
  color: #262626;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
`;

const FeatureCardMeta = styled.div`
  font-size: 10px;
  color: #595959;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
`;

const FeatureCardCustomPrice = styled.div`
  margin-top: 4px;
  width: 100%;
  min-width: 0;

  .ant-input-number {
    width: 100% !important;
  }
`;

const BillingPeriodRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
`;

const BillingPeriodButton = styled.button<{ $selected: boolean }>`
  padding: 16px 20px;
  border: 2px solid ${(p) => (p.$selected ? '#1890ff' : '#e8e8e8')};
  border-radius: 8px;
  background: ${(p) => (p.$selected ? '#e6f7ff' : '#fafafa')};
  font-size: 15px;
  font-weight: 600;
  color: #262626;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover {
    border-color: ${(p) => (p.$selected ? '#1890ff' : '#bfbfbf')};
    background: ${(p) => (p.$selected ? '#e6f7ff' : '#f5f5f5')};
  }
`;

const PricingOptionsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: flex-start;
`;

const ExtraUsersCard = styled.div`
  padding: 14px 16px;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  background: #fafafa;
`;

const ExtraUsersRow = styled.div`
  display: flex;
  flex-wrap: nowrap;
  gap: 12px;
  align-items: center;
`;

const MutedText = styled.span`
  color: #8c8c8c;
  font-size: 13px;
  font-style: italic;
`;

const PriceComparison = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 16px;
`;

const PriceColumn = styled.div<{ $variant: 'old' | 'new' }>`
  padding: 16px;
  border-radius: 8px;
  border: 1px solid ${(p) => (p.$variant === 'new' ? '#b7eb8f' : '#e8e8e8')};
  background: ${(p) => (p.$variant === 'new' ? '#f6ffed' : '#fafafa')};
`;

const PriceColumnHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #595959;
`;

const PriceAmount = styled.div<{ $highlight?: boolean }>`
  font-size: 20px;
  font-weight: 700;
  color: ${(p) => (p.$highlight ? '#389e0d' : '#262626')};
  margin-bottom: 8px;
`;

const PriceBaseStruck = styled.span`
  display: block;
  font-size: 12px;
  font-weight: 500;
  color: #8c8c8c;
  text-decoration: line-through;
  margin-bottom: 4px;
`;

const PriceFinal = styled.span`
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: #389e0d;
`;

const PriceYearlyTotal = styled.div`
  font-size: 14px;
  color: #389e0d;
  margin-bottom: 8px;
`;

const PriceUsersSummary = styled.div`
  font-size: 12px;
  color: #595959;
  margin-bottom: 8px;
  line-height: 1.4;
`;

const PriceDetailList = styled.ul`
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  color: #595959;
  line-height: 1.6;
`;

const OnboardingCard = styled.div`
  border: 1px dashed #8286f6;
  background: #f3f0fe;
  border-radius: 8px;
  padding: 14px 16px;
`;

const OnboardingCardHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
`;

const OnboardingCardTitle = styled.span`
  font-size: 13px;
  font-weight: 700;
  color: #4338ca;
`;

const OnboardingCardMeta = styled.span`
  margin-left: auto;
  font-size: 11px;
  color: #4338ca;
`;

const OnboardingFieldsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
`;

const OnboardingField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const OnboardingFieldLabel = styled.label`
  font-size: 11px;
  font-weight: 600;
  color: #4338ca;
`;

const OnboardingSummaryCard = styled.div`
  margin-top: 12px;
  padding: 16px;
  border-radius: 8px;
  background: #f3f0fe;
  border: 1px solid #8286f6;
  color: #4338ca;
`;

const OnboardingSummaryHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
`;

const OnboardingSummaryTitle = styled.span`
  font-size: 13px;
  font-weight: 700;
`;

const OnboardingBadgeGroup = styled.div`
  display: flex;
  gap: 4px;
`;

const OnboardingBadge = styled.span`
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  background: white;
  border: 1px solid #8286f6;
  color: #4338ca;
`;

const OnboardingSummaryAmount = styled.div`
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 4px;
`;

const OnboardingSummaryUnit = styled.span`
  font-size: 13px;
  font-weight: 500;
  margin-left: 4px;
`;

const OnboardingSummaryMeta = styled.div`
  font-size: 12px;
`;

const FullScreenModalStyles = createGlobalStyle`
  .modal-pricing-fullscreen-wrap {
    padding: 0 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  .modal-pricing-fullscreen-wrap .ant-modal {
    top: 0 !important;
    margin: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: 100vw !important;
    padding-bottom: 0 !important;
  }
  .modal-pricing-fullscreen-wrap .ant-modal-content {
    height: 100% !important;
    display: flex !important;
    flex-direction: column !important;
  }
  .modal-pricing-fullscreen-wrap .ant-modal-body {
    flex: 1 !important;
    min-height: 0 !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
  }
  .modal-pricing-fullscreen-wrap .ant-modal-body > div,
  .modal-pricing-fullscreen-wrap .ant-modal-body .ant-spin-nested-loading,
  .modal-pricing-fullscreen-wrap .ant-modal-body .ant-spin-container {
    height: 100% !important;
    min-height: 0 !important;
  }
`;

export default ModalSwitchToNewPricing;
