import { handleError } from '@/utils';
import { CloseOutlined } from '@ant-design/icons';
import { Empty, Modal, Spin } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import styled, { createGlobalStyle } from 'styled-components';

const API = `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/offers`;

interface LogEntry {
  id: string;
  type: string;
  payload: any;
  ip_address: string | null;
  user_agent: string | null;
  user_id: string | null;
  actor: string | null;
  created_at: string;
}

interface OfferContext {
  id: string;
  hash: string;
  status: string;
  views: number;
  created_at: string;
  accepted_company: string | null;
}

interface OfferFeatureLine {
  title: string;
  group: string | null;
  quantity: number;
  default_price: number | null;
  effective_price: number | null;
  has_promo: boolean;
}

interface OfferPricingGroup {
  group: string;
  label: string;
  features: OfferFeatureLine[];
}

interface OfferPricing {
  is_yearly: boolean;
  recurring_monthly: number | null;
  recurring_yearly: number | null;
  recurring_monthly_equiv: number | null;
  catalogue_monthly: number | null;
  catalogue_yearly: number | null;
  pack_default_price: number | null;
  pack_effective_price: number | null;
  has_pack_promo: boolean;
  included_users: number;
  total_available_users: number;
  extra_users_pack_quantity: number;
  total_extra_users: number;
  extra_users_default_price: number | null;
  extra_users_effective_price: number | null;
  extra_users_total: number | null;
  has_extra_users_promo: boolean;
  boosters: OfferFeatureLine[];
  integrations: OfferFeatureLine[];
  extra_features: OfferFeatureLine[];
  included_features_by_group: OfferPricingGroup[];
}

interface AcceptanceDetails {
  accepted_at: string | null;
  company: string | null;
  vat: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  billing_period: string | null;
  /** The period the offer was sent with: differs from billing_period when the customer switched before accepting. */
  offered_billing_period: string | null;
  pack_name: string | null;
  onboarding_pack: string | null;
  onboarding_price: number | null;
  pricing: OfferPricing | null;
}

interface RefusalDetails {
  refused_at: string | null;
  reason: string | null;
  pack_name: string | null;
  billing_period: string | null;
  onboarding_pack: string | null;
  onboarding_price: number | null;
}

const COUNTRY_LABELS: Record<string, string> = {
  BE: 'Belgique',
  FR: 'France',
  LU: 'Luxembourg',
  NL: 'Pays-Bas',
  DE: 'Allemagne',
  ES: 'Espagne',
  IT: 'Italie',
  CH: 'Suisse',
};

const formatCountry = (code: string | null): string => {
  if (!code) return '—';
  const upper = code.toUpperCase();
  return COUNTRY_LABELS[upper] ? `${COUNTRY_LABELS[upper]} (${upper})` : upper;
};

const formatCents = (cents: number | null): string => {
  if (cents === null || cents === undefined) return '—';
  return new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
};

const cap = (s: string | null): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '—');

interface EventMeta {
  label: string;
  icon: string;
  category: 'success' | 'danger' | 'info' | 'neutral' | 'highlight';
}

const META: Record<string, EventMeta> = {
  created: { label: 'Offre créée', icon: '📝', category: 'highlight' },
  updated: { label: 'Offre modifiée', icon: '✏️', category: 'highlight' },
  expiration_renewed: { label: 'Validité prolongée', icon: '⏳', category: 'highlight' },
  account_prefill_opened: { label: 'Création de compte ouverte', icon: '🧾', category: 'neutral' },
  account_created: { label: "Compte créé depuis l'offre", icon: '🏢', category: 'highlight' },
  page_loaded: { label: 'Page chargée', icon: '🌐', category: 'info' },
  viewed: { label: "Page de l'offre ouverte", icon: '👀', category: 'info' },
  billing_period_switched: { label: 'A changé la période de facturation', icon: '🔄', category: 'neutral' },
  see_more_features_clicked: { label: 'A déplié les features cachées', icon: '👁️', category: 'neutral' },
  see_less_features_clicked: { label: 'A replié les features', icon: '👁️', category: 'neutral' },
  pdf_download_clicked: { label: 'A cliqué pour télécharger le PDF', icon: '📥', category: 'neutral' },
  pdf_downloaded: { label: 'A téléchargé le PDF', icon: '📥', category: 'neutral' },
  shyfter_site_clicked: { label: 'A cliqué sur le lien shyfter.com', icon: '🔗', category: 'neutral' },
  sales_email_clicked: { label: "A cliqué sur l'email du sales", icon: '📧', category: 'neutral' },
  accept_clicked: { label: "A cliqué sur 'Accepter cette offre'", icon: '✋', category: 'success' },
  accept_country_picked: { label: 'A choisi son pays', icon: '🌍', category: 'success' },
  accept_other_country_picked: { label: "A choisi 'Autre pays'", icon: '🌍', category: 'success' },
  accept_step_country: { label: "A ouvert l'étape pays", icon: '➡️', category: 'success' },
  accept_step_search: { label: "Est passé à l'étape recherche", icon: '🔍', category: 'success' },
  accept_step_form: { label: "Est passé à l'étape formulaire", icon: '📝', category: 'success' },
  accept_back_to_country: { label: 'Est retourné au choix du pays', icon: '↩️', category: 'neutral' },
  accept_back_to_search: { label: 'Est retourné à la recherche', icon: '↩️', category: 'neutral' },
  accept_company_searched: { label: 'A cherché sa société', icon: '🔎', category: 'success' },
  accept_company_picked: { label: 'A sélectionné sa société', icon: '🏢', category: 'success' },
  accept_company_enriched: { label: 'Données société complétées', icon: '🏢', category: 'success' },
  accept_submit_attempted: { label: "A soumis le formulaire d'acceptation", icon: '📤', category: 'success' },
  accept_failed: { label: "L'acceptation a échoué", icon: '⚠️', category: 'danger' },
  accept_cancelled: { label: "A fermé la fenêtre d'acceptation", icon: '⏎', category: 'neutral' },
  accepted: { label: "🎉 A accepté l'offre", icon: '🎉', category: 'highlight' },
  refuse_clicked: { label: "A cliqué sur 'Refuser l'offre'", icon: '✋', category: 'danger' },
  refuse_cancelled: { label: 'A fermé la fenêtre de refus', icon: '⏎', category: 'neutral' },
  refuse_submitted: { label: 'A soumis le refus', icon: '📤', category: 'danger' },
  refuse_failed: { label: 'Le refus a échoué', icon: '⚠️', category: 'danger' },
  refused: { label: "❌ A refusé l'offre", icon: '🚫', category: 'danger' },
};

const FRENCH_BILLING_LABEL: Record<string, string> = { monthly: 'Mensuel', yearly: 'Annuel' };

const formatPayload = (type: string, payload: any): string | null => {
  if (!payload || typeof payload !== 'object') return null;

  if (type === 'billing_period_switched') {
    const from = FRENCH_BILLING_LABEL[payload.from] || payload.from;
    const to = FRENCH_BILLING_LABEL[payload.to] || payload.to;
    return `${from} → ${to}`;
  }
  if (type === 'expiration_renewed') {
    const from = payload.from ? moment(payload.from).format('DD/MM/YYYY') : '—';
    const to = payload.to ? moment(payload.to).format('DD/MM/YYYY') : '—';
    return `${from} → ${to}${payload.was_expired ? ' — offre réactivée' : ''}`;
  }
  if (type === 'updated' && Array.isArray(payload.changed_fields)) {
    const FIELD_LABELS: Record<string, string> = {
      pack_id: 'Pack',
      billing_period: 'Période',
      language: 'Langue',
      included_users: 'Users inclus',
      total_users: 'Users total',
      custom_pack_price: 'Prix du pack',
      extra_users_pack_quantity: 'Packs users en plus',
      extra_users_pack_price: 'Prix pack users',
      extra_feature_ids: 'Features',
      custom_feature_prices: 'Prix features',
      custom_feature_quantities: 'Quantités features',
      onboarding_pack: 'Onboarding',
      onboarding_price: 'Prix onboarding',
      expires_at: 'Expiration',
    };
    const fields = payload.changed_fields.map((f: string) => FIELD_LABELS[f] || f);
    return fields.length ? `Champs modifiés : ${fields.join(', ')}` : null;
  }
  if (type === 'accept_country_picked' && payload.country) {
    return `Pays : ${payload.country}`;
  }
  if (type === 'accept_company_searched' && payload.q) {
    return `Recherche : « ${payload.q} »`;
  }
  if (type === 'accept_company_picked' && payload.company) {
    return `${payload.company}${payload.vat ? ` — ${payload.vat}` : ''}`;
  }
  if (type === 'accept_submit_attempted' && payload.country) {
    return `Société renseignée${payload.has_vat ? ' avec TVA' : ''}, pays ${payload.country}`;
  }
  if (type === 'accepted' && payload.company) {
    return `${payload.company}${payload.email ? ` (${payload.email})` : ''}`;
  }
  if (type === 'refused' && payload.reason) {
    return `« ${payload.reason} »`;
  }
  if (type === 'see_more_features_clicked' && payload.total) {
    return `${payload.total} features au total`;
  }
  if ((type === 'accept_failed' || type === 'refuse_failed') && payload.message) {
    return String(payload.message);
  }
  if ((type === 'accept_cancelled' || type === 'refuse_cancelled') && payload.via) {
    return `Fermée via : ${VIA_LABELS[payload.via] || payload.via}`;
  }
  return null;
};

const VIA_LABELS: Record<string, string> = {
  escape: 'touche Échap',
  close_icon: 'croix de fermeture',
  cancel_button: 'bouton Annuler',
  overlay: 'clic en dehors',
};

const CATEGORY_COLORS: Record<string, { dot: string; bg: string; text: string }> = {
  success: { dot: '#22EF84', bg: '#ECFFF6', text: '#005961' },
  danger: { dot: '#EF4444', bg: '#FEF2F2', text: '#B91C1C' },
  info: { dot: '#3B82F6', bg: '#EFF6FF', text: '#1E40AF' },
  neutral: { dot: '#9CA3AF', bg: '#F9FAFB', text: '#374151' },
  highlight: { dot: '#005961', bg: '#ECFFF6', text: '#005961' },
};

interface Props {
  visible: boolean;
  offerId: string | null;
  onClose: () => void;
}

const OfferLogsModal: React.FC<Props> = ({ visible, offerId, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [offer, setOffer] = useState<OfferContext | null>(null);
  const [acceptance, setAcceptance] = useState<AcceptanceDetails | null>(null);
  const [refusal, setRefusal] = useState<RefusalDetails | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);

  useEffect(() => {
    if (!visible || !offerId) return;
    setLoading(true);
    setLogs([]);
    setOffer(null);
    setAcceptance(null);
    setRefusal(null);
    setDetailsVisible(false);
    Axios.get(`${API}/${offerId}/logs`)
      .then(({ data }) => {
        setLogs(data.logs || []);
        setOffer(data.offer || null);
        setAcceptance(data.acceptance || null);
        setRefusal(data.refusal || null);
      })
      .catch(handleError)
      .finally(() => setLoading(false));
  }, [visible, offerId]);

  const counts = logs.reduce<Record<string, number>>((acc, l) => {
    acc[l.type] = (acc[l.type] || 0) + 1;
    return acc;
  }, {});

  const groupedByDay: Record<string, LogEntry[]> = {};
  logs.forEach((l) => {
    const day = moment.utc(l.created_at).local().format('YYYY-MM-DD');
    if (!groupedByDay[day]) groupedByDay[day] = [];
    groupedByDay[day].push(l);
  });

  const pricing = acceptance?.pricing ?? null;
  const packName = acceptance?.pack_name ?? null;

  return (
    <>
      <OfferLogsModalGlobalStyles />
      <Modal
        visible={visible}
        onCancel={onClose}
        footer={null}
        title={null}
        width={760}
        closable={false}
        bodyStyle={{ padding: 0 }}
        wrapClassName="offer-logs-modal-wrap"
      >
        <Header>
          <HeaderLeft>
            <HeaderEyebrow>Activité de l'offre</HeaderEyebrow>
            <HeaderTitle>
              {offer?.accepted_company || (offer ? `Offre #${offer.hash.substring(0, 8)}` : 'Chargement…')}
            </HeaderTitle>
          </HeaderLeft>
          <CloseButton onClick={onClose} aria-label="Fermer">
            <CloseOutlined />
          </CloseButton>
        </Header>

        {loading ? (
          <LoadingWrap>
            <Spin size="large" />
          </LoadingWrap>
        ) : logs.length === 0 ? (
          <EmptyWrap>
            <Empty description="Aucun événement enregistré pour cette offre" />
          </EmptyWrap>
        ) : (
          <>
            <StatsRow>
              <StatCard>
                <StatValue>{counts.viewed || 0}</StatValue>
                <StatLabel>Vues client</StatLabel>
              </StatCard>
              <StatCard>
                <StatValue>{counts.billing_period_switched || 0}</StatValue>
                <StatLabel>Changements période</StatLabel>
              </StatCard>
              <StatCard>
                <StatValue>{counts.accept_clicked || 0}</StatValue>
                <StatLabel>Clics Accepter</StatLabel>
              </StatCard>
              <StatCard>
                <StatValue>{(counts.pdf_downloaded || 0) + (counts.pdf_download_clicked || 0)}</StatValue>
                <StatLabel>Téléchargements PDF</StatLabel>
              </StatCard>
              <StatCard>
                <StatValue>{logs.length}</StatValue>
                <StatLabel>Événements</StatLabel>
              </StatCard>
            </StatsRow>

            {acceptance && (
              <AcceptanceCard>
                <AcceptanceHeader>
                  <AcceptanceBadge>🎉 Offre acceptée</AcceptanceBadge>
                  {acceptance.accepted_at && (
                    <AcceptanceDate>
                      le {moment.utc(acceptance.accepted_at).local().format('DD/MM/YYYY à HH:mm')}
                    </AcceptanceDate>
                  )}
                </AcceptanceHeader>

                <AcceptanceGrid>
                  <AcceptanceSection>
                    <AcceptanceSectionTitle>🏢 Société</AcceptanceSectionTitle>
                    <AcceptanceField>
                      <AcceptanceLabel>Nom</AcceptanceLabel>
                      <AcceptanceValue>{acceptance.company || '—'}</AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Numéro de TVA</AcceptanceLabel>
                      <AcceptanceValue>{acceptance.vat || 'Non renseigné'}</AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Pays</AcceptanceLabel>
                      <AcceptanceValue>{formatCountry(acceptance.country)}</AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Adresse</AcceptanceLabel>
                      <AcceptanceValue>
                        {acceptance.address || acceptance.zip || acceptance.city ? (
                          <>
                            {acceptance.address && <div>{acceptance.address}</div>}
                            {(acceptance.zip || acceptance.city) && (
                              <div>{[acceptance.zip, acceptance.city].filter(Boolean).join(' ')}</div>
                            )}
                          </>
                        ) : (
                          'Non renseignée'
                        )}
                      </AcceptanceValue>
                    </AcceptanceField>
                  </AcceptanceSection>

                  <AcceptanceSection>
                    <AcceptanceSectionTitle>👤 Contact</AcceptanceSectionTitle>
                    <AcceptanceField>
                      <AcceptanceLabel>Nom</AcceptanceLabel>
                      <AcceptanceValue>
                        {[acceptance.first_name, acceptance.last_name].filter(Boolean).join(' ') || '—'}
                      </AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Email</AcceptanceLabel>
                      <AcceptanceValue>
                        {acceptance.email ? <a href={`mailto:${acceptance.email}`}>{acceptance.email}</a> : '—'}
                      </AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Téléphone</AcceptanceLabel>
                      <AcceptanceValue>{acceptance.phone || 'Non renseigné'}</AcceptanceValue>
                    </AcceptanceField>
                  </AcceptanceSection>

                  <AcceptanceSection>
                    <AcceptanceSectionTitle>📦 Offre choisie</AcceptanceSectionTitle>
                    <AcceptanceField>
                      <AcceptanceLabel>Pack</AcceptanceLabel>
                      <AcceptanceValue>
                        {acceptance.pack_name
                          ? acceptance.pack_name.charAt(0).toUpperCase() + acceptance.pack_name.slice(1)
                          : '—'}
                      </AcceptanceValue>
                    </AcceptanceField>
                    <AcceptanceField>
                      <AcceptanceLabel>Période de facturation</AcceptanceLabel>
                      <AcceptanceValue>
                        <BillingTag $yearly={acceptance.billing_period === 'yearly'}>
                          {FRENCH_BILLING_LABEL[acceptance.billing_period || ''] || acceptance.billing_period || '—'}
                          {acceptance.billing_period === 'yearly' && ' (−15%)'}
                        </BillingTag>
                        {acceptance.offered_billing_period &&
                          acceptance.offered_billing_period !== acceptance.billing_period && (
                            <BillingSwitchNote>
                              🔄 Changé par le client : offre envoyée en{' '}
                              {(
                                FRENCH_BILLING_LABEL[acceptance.offered_billing_period] ||
                                acceptance.offered_billing_period
                              ).toLowerCase()}
                            </BillingSwitchNote>
                          )}
                      </AcceptanceValue>
                    </AcceptanceField>
                    {acceptance.pricing && (
                      <AcceptanceField>
                        <AcceptanceLabel>Montant récurrent (hors onboarding)</AcceptanceLabel>
                        <AcceptanceValue>
                          <RecurringAmount>
                            {formatCents(
                              acceptance.pricing.is_yearly
                                ? acceptance.pricing.recurring_yearly
                                : acceptance.pricing.recurring_monthly,
                            )}
                            <RecurringUnit>{acceptance.pricing.is_yearly ? '/ an' : '/ mois'}</RecurringUnit>
                          </RecurringAmount>
                          {acceptance.pricing.is_yearly && acceptance.pricing.recurring_monthly_equiv !== null && (
                            <RecurringEquiv>
                              ≈ {formatCents(acceptance.pricing.recurring_monthly_equiv)} / mois · −15%
                            </RecurringEquiv>
                          )}
                        </AcceptanceValue>
                      </AcceptanceField>
                    )}
                    {acceptance.onboarding_pack && (acceptance.onboarding_price || 0) > 0 && (
                      <AcceptanceField>
                        <AcceptanceLabel>Onboarding</AcceptanceLabel>
                        <AcceptanceValue>
                          {acceptance.onboarding_pack} — {formatCents(acceptance.onboarding_price)}
                        </AcceptanceValue>
                      </AcceptanceField>
                    )}
                    {acceptance.pricing && (
                      <DetailsButton type="button" onClick={() => setDetailsVisible(true)}>
                        Voir tous les détails
                      </DetailsButton>
                    )}
                  </AcceptanceSection>
                </AcceptanceGrid>
              </AcceptanceCard>
            )}

            {refusal && (
              <RefusalCard>
                <RefusalHeader>
                  <RefusalBadge>❌ Offre refusée</RefusalBadge>
                  {refusal.refused_at && (
                    <RefusalDate>le {moment.utc(refusal.refused_at).local().format('DD/MM/YYYY à HH:mm')}</RefusalDate>
                  )}
                </RefusalHeader>

                <RefusalBody>
                  {refusal.reason ? (
                    <RefusalReason>
                      <RefusalReasonLabel>💬 Raison communiquée par le client</RefusalReasonLabel>
                      <RefusalReasonText>{refusal.reason}</RefusalReasonText>
                    </RefusalReason>
                  ) : (
                    <RefusalReason>
                      <RefusalReasonLabel>💬 Raison communiquée par le client</RefusalReasonLabel>
                      <RefusalReasonEmpty>Aucune raison communiquée</RefusalReasonEmpty>
                    </RefusalReason>
                  )}

                  <RefusalContext>
                    <RefusalContextTitle>📦 Offre proposée</RefusalContextTitle>
                    <RefusalContextRow>
                      <RefusalContextLabel>Pack</RefusalContextLabel>
                      <RefusalContextValue>
                        {refusal.pack_name
                          ? refusal.pack_name.charAt(0).toUpperCase() + refusal.pack_name.slice(1)
                          : '—'}
                      </RefusalContextValue>
                    </RefusalContextRow>
                    <RefusalContextRow>
                      <RefusalContextLabel>Période</RefusalContextLabel>
                      <RefusalContextValue>
                        <BillingTag $yearly={refusal.billing_period === 'yearly'}>
                          {FRENCH_BILLING_LABEL[refusal.billing_period || ''] || refusal.billing_period || '—'}
                          {refusal.billing_period === 'yearly' && ' (−15%)'}
                        </BillingTag>
                      </RefusalContextValue>
                    </RefusalContextRow>
                    {refusal.onboarding_pack && (refusal.onboarding_price || 0) > 0 && (
                      <RefusalContextRow>
                        <RefusalContextLabel>Onboarding</RefusalContextLabel>
                        <RefusalContextValue>
                          {refusal.onboarding_pack} — {formatCents(refusal.onboarding_price)}
                        </RefusalContextValue>
                      </RefusalContextRow>
                    )}
                  </RefusalContext>
                </RefusalBody>
              </RefusalCard>
            )}

            <TimelineWrap>
              {Object.keys(groupedByDay).map((day) => (
                <DayGroup key={day}>
                  <DayHeader>{moment(day).format('dddd D MMMM YYYY')}</DayHeader>
                  <Timeline>
                    {groupedByDay[day].map((l) => {
                      const meta = META[l.type] || { label: l.type, icon: '•', category: 'neutral' as const };
                      const colors = CATEGORY_COLORS[meta.category];
                      const detail = formatPayload(l.type, l.payload);
                      const isHighlight = meta.category === 'highlight';
                      return (
                        <TimelineItem key={l.id}>
                          <TimelineDot $color={colors.dot} $highlight={isHighlight} />
                          <TimelineBody>
                            <TimelineRow>
                              <TimelineIcon>{meta.icon}</TimelineIcon>
                              <TimelineLabel $highlight={isHighlight}>{meta.label}</TimelineLabel>
                              {l.actor && <TimelineActor>par {l.actor}</TimelineActor>}
                              <TimelineSpacer />
                              <TimelineTime title={moment.utc(l.created_at).local().format('DD/MM/YYYY HH:mm:ss')}>
                                {moment.utc(l.created_at).local().format('HH:mm')}
                              </TimelineTime>
                            </TimelineRow>
                            {detail && <TimelineDetail>{detail}</TimelineDetail>}
                          </TimelineBody>
                        </TimelineItem>
                      );
                    })}
                  </Timeline>
                </DayGroup>
              ))}
            </TimelineWrap>
          </>
        )}
      </Modal>

      <Modal
        visible={detailsVisible}
        onCancel={() => setDetailsVisible(false)}
        footer={null}
        title={null}
        width={680}
        closable={false}
        bodyStyle={{ padding: 0 }}
        wrapClassName="offer-logs-modal-wrap"
      >
        <Header>
          <HeaderLeft>
            <HeaderEyebrow>Détails de l'offre signée</HeaderEyebrow>
            <HeaderTitle>{cap(packName)}</HeaderTitle>
          </HeaderLeft>
          <CloseButton onClick={() => setDetailsVisible(false)} aria-label="Fermer">
            <CloseOutlined />
          </CloseButton>
        </Header>

        {pricing &&
          (() => {
            const p = pricing;
            const recurring = p.is_yearly ? p.recurring_yearly : p.recurring_monthly;
            const catalogue = p.is_yearly ? p.catalogue_yearly : p.catalogue_monthly;
            const hasGlobalPromo = catalogue !== null && recurring !== null && catalogue > recurring;
            const otherExtras = p.extra_features.filter(
              (f) => f.group !== 'boosters' && f.group !== 'integrations',
            );
            const renderLine = (f: OfferFeatureLine, i: number) => (
              <DetailsRow key={i}>
                <span>
                  {f.title}
                  {f.quantity > 1 ? ` ×${f.quantity}` : ''}
                </span>
                <span>
                  {formatCents(f.effective_price)}
                  {f.has_promo && <PromoOld>{formatCents(f.default_price)}</PromoOld>}
                </span>
              </DetailsRow>
            );
            return (
              <DetailsBody>
                <DetailsHero>
                  <DetailsHeroLabel>Montant récurrent · hors onboarding</DetailsHeroLabel>
                  <DetailsHeroValue>
                    {formatCents(recurring)} <small>{p.is_yearly ? '/ an' : '/ mois'}</small>
                  </DetailsHeroValue>
                  {p.is_yearly && p.recurring_monthly_equiv !== null && (
                    <DetailsHeroSub>≈ {formatCents(p.recurring_monthly_equiv)} / mois · remise annuelle −15%</DetailsHeroSub>
                  )}
                  {hasGlobalPromo && (
                    <DetailsHeroSub>
                      Prix catalogue <s>{formatCents(catalogue)}</s>
                    </DetailsHeroSub>
                  )}
                </DetailsHero>

                <DetailsSection>
                  <DetailsSectionTitle>Pack &amp; utilisateurs</DetailsSectionTitle>
                  <DetailsRow>
                    <span>Pack {cap(packName)}</span>
                    <span>
                      {formatCents(p.pack_effective_price)}
                      {p.has_pack_promo && <PromoOld>{formatCents(p.pack_default_price)}</PromoOld>}
                    </span>
                  </DetailsRow>
                  <DetailsRow>
                    <span>Utilisateurs inclus</span>
                    <span>{p.included_users}</span>
                  </DetailsRow>
                  {p.extra_users_pack_quantity > 0 && (
                    <DetailsRow>
                      <span>Utilisateurs supplémentaires (+{p.total_extra_users})</span>
                      <span>
                        {formatCents(p.extra_users_total)}
                        {p.has_extra_users_promo && (
                          <PromoOld>{formatCents((p.extra_users_default_price || 0) * p.extra_users_pack_quantity)}</PromoOld>
                        )}
                      </span>
                    </DetailsRow>
                  )}
                  <DetailsRow>
                    <span>
                      <strong>Total utilisateurs</strong>
                    </span>
                    <span>
                      <strong>{p.total_available_users}</strong>
                    </span>
                  </DetailsRow>
                </DetailsSection>

                {p.boosters.length > 0 && (
                  <DetailsSection>
                    <DetailsSectionTitle>Boosters</DetailsSectionTitle>
                    {p.boosters.map(renderLine)}
                  </DetailsSection>
                )}

                {p.integrations.length > 0 && (
                  <DetailsSection>
                    <DetailsSectionTitle>Intégrations</DetailsSectionTitle>
                    {p.integrations.map(renderLine)}
                  </DetailsSection>
                )}

                {otherExtras.length > 0 && (
                  <DetailsSection>
                    <DetailsSectionTitle>Options supplémentaires</DetailsSectionTitle>
                    {otherExtras.map(renderLine)}
                  </DetailsSection>
                )}

                {p.included_features_by_group.length > 0 && (
                  <DetailsSection>
                    <DetailsSectionTitle>Features incluses dans le pack</DetailsSectionTitle>
                    {p.included_features_by_group.map((g) => (
                      <FeatureGroup key={g.group}>
                        <FeatureGroupLabel>{g.label}</FeatureGroupLabel>
                        <FeatureList>
                          {g.features.map((f, i) => (
                            <FeatureItem key={i}>{f.title}</FeatureItem>
                          ))}
                        </FeatureList>
                      </FeatureGroup>
                    ))}
                  </DetailsSection>
                )}
              </DetailsBody>
            );
          })()}
      </Modal>
    </>
  );
};

const OfferLogsModalGlobalStyles = createGlobalStyle`
  .offer-logs-modal-wrap .ant-modal-content {
    border-radius: 12px;
    overflow: hidden;
  }
`;

const Header = styled.div`
  background: linear-gradient(135deg, #005961 0%, #00424a 100%);
  color: white;
  padding: 22px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const HeaderLeft = styled.div``;

const HeaderEyebrow = styled.div`
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.78);
  margin-bottom: 4px;
  font-weight: 600;
`;

const HeaderTitle = styled.div`
  font-size: 19px;
  font-weight: 700;
  color: white;
`;

const CloseButton = styled.button`
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;

  &:hover {
    background: rgba(255, 255, 255, 0.25);
  }
`;

const LoadingWrap = styled.div`
  padding: 60px 0;
  text-align: center;
`;

const EmptyWrap = styled.div`
  padding: 48px 0;
`;

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
  padding: 20px 24px;
  background: #fafafb;
  border-bottom: 1px solid #ececec;

  @media (max-width: 720px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: white;
  padding: 12px 10px;
  border-radius: 10px;
  border: 1px solid #ececec;
  text-align: center;
`;

const StatValue = styled.div`
  font-size: 22px;
  font-weight: 700;
  color: #1f2c3d;
  line-height: 1.1;
`;

const StatLabel = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #51657a;
  font-weight: 600;
  margin-top: 4px;
`;

const AcceptanceCard = styled.div`
  margin: 20px 24px 0;
  background: linear-gradient(135deg, #ecfff6 0%, #f2fbfa 100%);
  border: 1px solid #b8ebd9;
  border-radius: 12px;
  padding: 18px 20px;
`;

const AcceptanceHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 8px;
`;

const AcceptanceBadge = styled.div`
  background: #005961;
  color: white;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.3px;
`;

const AcceptanceDate = styled.div`
  font-size: 12px;
  color: #005961;
  font-weight: 600;
`;

const AcceptanceGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`;

const AcceptanceSection = styled.div`
  background: white;
  border: 1px solid #e2f3ec;
  border-radius: 10px;
  padding: 12px 14px;
`;

const AcceptanceSectionTitle = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #005961;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ecfff6;
`;

const AcceptanceField = styled.div`
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }
`;

const AcceptanceLabel = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #9ca3af;
  font-weight: 600;
  margin-bottom: 2px;
`;

const AcceptanceValue = styled.div`
  font-size: 13px;
  color: #1f2c3d;
  font-weight: 500;
  line-height: 1.4;
  word-break: break-word;

  a {
    color: #005961;
    text-decoration: none;
    &:hover {
      text-decoration: underline;
    }
  }
`;

const BillingTag = styled.span<{ $yearly: boolean }>`
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  background: ${(p) => (p.$yearly ? '#005961' : '#EFF6FF')};
  color: ${(p) => (p.$yearly ? 'white' : '#1E40AF')};
`;

const BillingSwitchNote = styled.div`
  margin-top: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #c2410c;
`;

const RefusalCard = styled.div`
  margin: 20px 24px 0;
  background: linear-gradient(135deg, #fef2f2 0%, #fff7f5 100%);
  border: 1px solid #fecaca;
  border-radius: 12px;
  padding: 18px 20px;
`;

const RefusalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 8px;
`;

const RefusalBadge = styled.div`
  background: #b91c1c;
  color: white;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.3px;
`;

const RefusalDate = styled.div`
  font-size: 12px;
  color: #b91c1c;
  font-weight: 600;
`;

const RefusalBody = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 14px;

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`;

const RefusalReason = styled.div`
  background: white;
  border: 1px solid #fed7cc;
  border-radius: 10px;
  padding: 12px 14px;
`;

const RefusalReasonLabel = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #b91c1c;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #fef2f2;
`;

const RefusalReasonText = styled.div`
  font-size: 14px;
  color: #1f2c3d;
  line-height: 1.5;
  white-space: pre-wrap;
  font-style: italic;
  &::before {
    content: '« ';
    color: #9ca3af;
  }
  &::after {
    content: ' »';
    color: #9ca3af;
  }
`;

const RefusalReasonEmpty = styled.div`
  font-size: 13px;
  color: #9ca3af;
  font-style: italic;
`;

const RefusalContext = styled.div`
  background: white;
  border: 1px solid #fed7cc;
  border-radius: 10px;
  padding: 12px 14px;
`;

const RefusalContextTitle = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #b91c1c;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #fef2f2;
`;

const RefusalContextRow = styled.div`
  margin-bottom: 8px;
  &:last-child {
    margin-bottom: 0;
  }
`;

const RefusalContextLabel = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #9ca3af;
  font-weight: 600;
  margin-bottom: 2px;
`;

const RefusalContextValue = styled.div`
  font-size: 13px;
  color: #1f2c3d;
  font-weight: 500;
  line-height: 1.4;
`;

const TimelineWrap = styled.div`
  padding: 8px 32px 32px;
  max-height: 60vh;
  overflow-y: auto;
`;

const DayGroup = styled.div`
  &:not(:first-child) {
    margin-top: 24px;
  }
`;

const DayHeader = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: #9ca3af;
  margin: 14px 0 6px;
`;

const Timeline = styled.div`
  position: relative;
  padding-left: 14px;

  &::before {
    content: '';
    position: absolute;
    left: 5px;
    top: 8px;
    bottom: 8px;
    width: 1px;
    background: #e5e7eb;
  }
`;

const TimelineItem = styled.div`
  position: relative;
  padding: 10px 0 10px 22px;
`;

const TimelineDot = styled.div<{ $color: string; $highlight: boolean }>`
  position: absolute;
  left: ${(p) => (p.$highlight ? '-1px' : '0')};
  top: 14px;
  width: ${(p) => (p.$highlight ? '13px' : '11px')};
  height: ${(p) => (p.$highlight ? '13px' : '11px')};
  border-radius: 50%;
  background: ${(p) => p.$color};
  box-shadow: 0 0 0 ${(p) => (p.$highlight ? '4px' : '3px')} ${(p) => (p.$highlight ? p.$color + '22' : '#ffffff')};
  z-index: 1;
`;

const TimelineBody = styled.div``;

const TimelineRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const TimelineIcon = styled.div`
  font-size: 16px;
  line-height: 1;
  flex-shrink: 0;
`;

const TimelineLabel = styled.div<{ $highlight: boolean }>`
  font-size: 14px;
  font-weight: ${(p) => (p.$highlight ? 700 : 500)};
  color: ${(p) => (p.$highlight ? '#005961' : '#1F2C3D')};
  line-height: 1.3;
`;

const TimelineActor = styled.div`
  font-size: 11px;
  color: #8c8c8c;
  line-height: 1.3;
  flex-shrink: 0;
`;

const TimelineSpacer = styled.div`
  flex: 1;
`;

const TimelineTime = styled.div`
  font-size: 12px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
`;

const TimelineDetail = styled.div`
  font-size: 12px;
  color: #51657a;
  margin: 4px 0 0 26px;
  line-height: 1.5;
`;

const RecurringAmount = styled.div`
  font-size: 16px;
  font-weight: 700;
  color: #005961;
  display: flex;
  align-items: baseline;
  gap: 5px;
`;

const RecurringUnit = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: #51657a;
`;

const RecurringEquiv = styled.div`
  font-size: 11px;
  color: #51657a;
  margin-top: 2px;
`;

const DetailsButton = styled.button`
  margin-top: 12px;
  width: 100%;
  background: #005961;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: #00424a;
  }
`;

const DetailsBody = styled.div`
  padding: 20px 24px 28px;
  max-height: 70vh;
  overflow-y: auto;
`;

const DetailsHero = styled.div`
  background: linear-gradient(135deg, #ecfff6 0%, #f2fbfa 100%);
  border: 1px solid #b8ebd9;
  border-radius: 12px;
  padding: 16px 18px;
  margin-bottom: 18px;
`;

const DetailsHeroLabel = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #005961;
  font-weight: 700;
  margin-bottom: 4px;
`;

const DetailsHeroValue = styled.div`
  font-size: 26px;
  font-weight: 800;
  color: #005961;
  line-height: 1.1;

  small {
    font-size: 13px;
    font-weight: 600;
    color: #51657a;
  }
`;

const DetailsHeroSub = styled.div`
  font-size: 12px;
  color: #51657a;
  margin-top: 4px;

  s {
    color: #9ca3af;
  }
`;

const DetailsSection = styled.div`
  border: 1px solid #ececec;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
`;

const DetailsSectionTitle = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #1f2c3d;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f1f1f1;
`;

const DetailsRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  color: #1f2c3d;
  padding: 4px 0;

  & > span:last-child {
    font-weight: 600;
    white-space: nowrap;
    text-align: right;
  }
`;

const PromoOld = styled.span`
  margin-left: 6px;
  color: #9ca3af;
  text-decoration: line-through;
  font-weight: 500;
`;

const FeatureGroup = styled.div`
  margin-bottom: 10px;

  &:last-child {
    margin-bottom: 0;
  }
`;

const FeatureGroupLabel = styled.div`
  font-size: 11px;
  font-weight: 700;
  color: #005961;
  margin-bottom: 4px;
`;

const FeatureList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const FeatureItem = styled.span`
  background: #f4f7f6;
  border: 1px solid #e5ecea;
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 12px;
  color: #374151;
`;

export default OfferLogsModal;
