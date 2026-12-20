import {
  CheckCircleOutlined,
  CheckOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  DownloadOutlined,
  RocketOutlined,
} from '@ant-design/icons';
import { Button, Form, Input, message, Modal, Result, Spin } from 'antd';
import Axios from 'axios';
import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';

interface PackFeature {
  name: string;
  title: string;
  description: string;
  group: string;
}

interface ExtraFeature {
  name: string;
  title: string;
  group: string;
  quantity: number;
  priceCentimes: number;
}

interface Offer {
  hash: string;
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'refused' | 'expired';
  expired: boolean;
  views: number;
  language: string;
  expires_at: string;
  expires_at_formatted: string;
  billing_period: 'monthly' | 'yearly';
  pack: { id: number; name: string };
  pack_features: PackFeature[];
  extra_features: ExtraFeature[];
  included_users: number;
  total_available_users: number;
  pack_price_centimes: number;
  effective_monthly_centimes: number;
  effective_yearly_centimes: number | null;
  effective_monthly_equiv_centimes: number | null;
  is_yearly: boolean;
  onboarding_pack: string | null;
  onboarding_pack_label: string | null;
  onboarding_price_centimes: number | null;
  accepted_company: string | null;
  accepted_email: string | null;
  pdf_url: string;
  payment?: PaymentInfo | null;
  sales?: { first_name: string | null; last_name: string | null; email: string | null } | null;
}

interface PaymentInfo {
  qr_code_data_uri: string;
  beneficiary: string;
  iban: string;
  bic: string;
  amount: string;
  sub_total: string;
  tax: string;
  vat_applied: boolean;
  communication: string;
}

const API = `${process.env.REACT_APP_API_URL}/v3/offers`;

const SUPPORTED_LANGS = ['fr', 'en', 'nl', 'es'] as const;
type Lang = typeof SUPPORTED_LANGS[number];

const LOCALE_FOR_FORMAT: Record<Lang, string> = {
  fr: 'fr-BE',
  en: 'en-GB',
  nl: 'nl-BE',
  es: 'es-ES',
};

const STRINGS: Record<Lang, Record<string, string>> = {
  fr: {
    loading_error: 'Impossible de charger cette offre',
    not_found_title: 'Offre introuvable',
    not_found_sub: 'Le lien que vous avez utilisé semble invalide.',
    download_pdf: 'Télécharger en PDF',
    accepted_title: 'Merci ! Votre offre a été acceptée.',
    accepted_sub_our_team: 'Notre équipe',
    accepted_sub_after:
      'Une fois le paiement reçu, notre équipe va vous contacter sous 24h pour commencer la mise en place.',
    qr_title: '💸 Réglez maintenant pour commencer la mise en place',
    qr_subtitle:
      "Scannez ce QR code avec votre application bancaire pour payer votre devis d'onboarding en quelques secondes.",
    qr_iban: 'IBAN',
    qr_bic: 'BIC',
    qr_communication: 'Communication',
    qr_beneficiary: 'Bénéficiaire',
    qr_subtotal: 'Sous-total (HTVA)',
    qr_vat: 'TVA',
    qr_total: 'Total (TTC)',
    refused_title: 'Offre refusée',
    refused_sub: "Vous avez décliné cette offre. N'hésitez pas à nous recontacter si votre situation évolue.",
    expired_title: 'Cette offre a expiré',
    expired_sub:
      "Elle était valable jusqu'au {{date}}. Contactez votre interlocuteur Shyfter pour en générer une nouvelle.",
    msg_accepted: 'Offre acceptée',
    msg_accept_failed: "Impossible d'accepter l'offre",
    msg_refused: 'Offre refusée',
    msg_refuse_failed: 'Impossible de refuser',
    hero_badge: '🎁 Votre offre',
    hero_title: 'Une proposition Shyfter sur mesure',
    valid_until: "Valable jusqu'au",
    sub_yearly: 'Abonnement annuel',
    sub_monthly: 'Abonnement mensuel',
    billing_choice_title: 'Choisissez votre période de facturation',
    billing_choice_monthly: 'Mensuel',
    billing_choice_yearly: 'Annuel (-15%)',
    err_billing_required: 'Choisissez une période de facturation',
    pack: 'Pack',
    users_available: 'utilisateurs disponibles',
    users_included: 'inclus',
    users_extra: 'extra',
    per_year_excl_vat: '/an HTVA',
    per_month_excl_vat: '/mois HTVA',
    equivalent: 'soit',
    per_month: '/mois',
    features_included_title: 'Inclus dans votre pack',
    see_less: 'Voir moins',
    see_more: 'Voir plus ({{n}})',
    boosters_title: 'Boosters & intégrations',
    onboarding_fee: "🚀 Frais d'onboarding",
    one_shot: 'One-shot',
    onboarding_pack_label: "Pack d'onboarding",
    per_unique_excl_vat: '/unique HTVA',
    cta_accept: 'Accepter cette offre',
    cta_refuse: "Refuser l'offre",
    footer_line1: 'Shyfter SA — Boulevard de Waterloo 30, 1000 Bruxelles',
    footer_line2_pre: 'Une question ? Contactez votre interlocuteur Shyfter ou écrivez à ',
    footer_contact_sales: 'Une question ? Contactez votre interlocuteur {{name}} (',
    footer_contact_sales_suffix: ').',
    accept_badge: "✨ Plus qu'une étape",
    accept_title: 'Confirmons votre acceptation',
    accept_sub_country: 'Sélectionnez votre pays pour démarrer',
    accept_sub_search: 'Trouvons votre société en quelques caractères',
    accept_sub_form: 'Vérifiez vos informations avant de valider',
    country_BE: 'Belgique',
    country_FR: 'France',
    country_LU: 'Luxembourg',
    country_NL: 'Pays-Bas',
    country_DE: 'Allemagne',
    country_ES: 'Espagne',
    country_IT: 'Italie',
    country_CH: 'Suisse',
    country_other: 'Autre pays',
    back_change_country: '← Changer de pays',
    search_placeholder: 'Tapez le nom de votre société…',
    err_pappers_not_configured: 'Recherche indisponible — remplissez manuellement ci-dessous.',
    err_unsupported_country: 'Pays non supporté par la recherche. Remplissez manuellement.',
    err_pappers_generic: 'Recherche indisponible. Remplissez manuellement.',
    no_results: 'Aucune société trouvée pour "{{q}}".',
    back_change_company: '← Choisir une autre société',
    field_company: 'Nom de la société',
    field_first_name: 'Prénom',
    field_last_name: 'Nom',
    field_email: 'Email',
    field_phone: 'Téléphone',
    field_vat: 'N° TVA',
    field_address: 'Adresse',
    field_zip: 'Code postal',
    field_city: 'Ville',
    field_country: 'Pays',
    err_required: 'Requis',
    err_invalid_email: 'Email invalide',
    cancel: 'Annuler',
    submit_accept: "Accepter l'offre",
    refuse_title: "Refuser l'offre",
    refuse_badge: '💬 Votre retour compte',
    refuse_subtitle: 'Aidez-nous à comprendre votre choix',
    refuse_intro:
      'Si vous le souhaitez, dites-nous pourquoi cette offre ne correspond pas à votre besoin. Votre retour nous aide à mieux vous accompagner.',
    refuse_reason_label: 'Raison (optionnel)',
    refuse_reason_placeholder: 'Trop cher, mauvais timing, autre solution choisie...',
    submit_refuse: 'Confirmer le refus',
  },
  en: {
    loading_error: 'Could not load this offer',
    not_found_title: 'Offer not found',
    not_found_sub: 'The link you used seems invalid.',
    download_pdf: 'Download as PDF',
    accepted_title: 'Thank you! Your offer has been accepted.',
    accepted_sub_our_team: 'Our team',
    accepted_sub_after:
      'Once we have received the payment, our team will get back to you within 24 hours to start the setup.',
    qr_title: '💸 Pay now to start the setup',
    qr_subtitle: 'Scan this QR code with your banking app to pay your onboarding quote in seconds.',
    qr_iban: 'IBAN',
    qr_bic: 'BIC',
    qr_communication: 'Reference',
    qr_beneficiary: 'Recipient',
    qr_subtotal: 'Subtotal (excl. VAT)',
    qr_vat: 'VAT',
    qr_total: 'Total (incl. VAT)',
    refused_title: 'Offer declined',
    refused_sub: 'You declined this offer. Feel free to contact us again if your situation changes.',
    expired_title: 'This offer has expired',
    expired_sub: 'It was valid until {{date}}. Reach out to your Shyfter contact to generate a new one.',
    msg_accepted: 'Offer accepted',
    msg_accept_failed: 'Could not accept the offer',
    msg_refused: 'Offer declined',
    msg_refuse_failed: 'Could not decline the offer',
    hero_badge: '🎁 Your offer',
    hero_title: 'A tailored Shyfter proposal',
    valid_until: 'Valid until',
    sub_yearly: 'Yearly subscription',
    sub_monthly: 'Monthly subscription',
    billing_choice_title: 'Choose your billing period',
    billing_choice_monthly: 'Monthly',
    billing_choice_yearly: 'Yearly (-15%)',
    err_billing_required: 'Please choose a billing period',
    pack: 'Pack',
    users_available: 'users available',
    users_included: 'included',
    users_extra: 'extra',
    per_year_excl_vat: '/year excl. VAT',
    per_month_excl_vat: '/month excl. VAT',
    equivalent: 'i.e.',
    per_month: '/month',
    features_included_title: 'Included in your pack',
    see_less: 'See less',
    see_more: 'See more ({{n}})',
    boosters_title: 'Boosters & integrations',
    onboarding_fee: '🚀 Onboarding fee',
    one_shot: 'One-shot',
    onboarding_pack_label: 'Onboarding pack',
    per_unique_excl_vat: '/one-shot excl. VAT',
    cta_accept: 'Accept this offer',
    cta_refuse: 'Decline offer',
    footer_line1: 'Shyfter SA — Boulevard de Waterloo 30, 1000 Brussels',
    footer_line2_pre: 'A question? Reach out to your Shyfter contact or email ',
    footer_contact_sales: 'A question? Reach out to {{name}} (',
    footer_contact_sales_suffix: ').',
    accept_badge: '✨ One last step',
    accept_title: "Let's confirm your acceptance",
    accept_sub_country: 'Select your country to get started',
    accept_sub_search: 'Find your company in just a few letters',
    accept_sub_form: 'Review your details before validating',
    country_BE: 'Belgium',
    country_FR: 'France',
    country_LU: 'Luxembourg',
    country_NL: 'Netherlands',
    country_DE: 'Germany',
    country_ES: 'Spain',
    country_IT: 'Italy',
    country_CH: 'Switzerland',
    country_other: 'Other country',
    back_change_country: '← Change country',
    search_placeholder: 'Type your company name…',
    err_pappers_not_configured: 'Search unavailable — please fill in manually below.',
    err_unsupported_country: 'Search not supported for this country. Please fill in manually.',
    err_pappers_generic: 'Search unavailable. Please fill in manually.',
    no_results: 'No companies found for "{{q}}".',
    back_change_company: '← Choose another company',
    field_company: 'Company name',
    field_first_name: 'First name',
    field_last_name: 'Last name',
    field_email: 'Email',
    field_phone: 'Phone',
    field_vat: 'VAT number',
    field_address: 'Address',
    field_zip: 'ZIP code',
    field_city: 'City',
    field_country: 'Country',
    err_required: 'Required',
    err_invalid_email: 'Invalid email',
    cancel: 'Cancel',
    submit_accept: 'Accept the offer',
    refuse_title: 'Decline offer',
    refuse_badge: '💬 Your feedback matters',
    refuse_subtitle: 'Help us understand your choice',
    refuse_intro:
      "If you wish, tell us why this offer doesn't fit your needs. Your feedback helps us serve you better.",
    refuse_reason_label: 'Reason (optional)',
    refuse_reason_placeholder: 'Too expensive, bad timing, chose another solution...',
    submit_refuse: 'Confirm decline',
  },
  nl: {
    loading_error: 'Kan deze offerte niet laden',
    not_found_title: 'Offerte niet gevonden',
    not_found_sub: 'De gebruikte link lijkt ongeldig.',
    download_pdf: 'Downloaden als PDF',
    accepted_title: 'Bedankt! Uw offerte is aanvaard.',
    accepted_sub_after:
      'Zodra we de betaling hebben ontvangen, neemt ons team binnen 24 uur contact met u op om de implementatie op te starten.',
    qr_title: '💸 Betaal nu om de implementatie te starten',
    qr_subtitle: 'Scan deze QR-code met uw bank-app om uw onboarding-offerte in enkele seconden te betalen.',
    qr_iban: 'IBAN',
    qr_bic: 'BIC',
    qr_communication: 'Mededeling',
    qr_beneficiary: 'Begunstigde',
    qr_subtotal: 'Subtotaal (excl. btw)',
    qr_vat: 'Btw',
    qr_total: 'Totaal (incl. btw)',
    refused_title: 'Offerte geweigerd',
    refused_sub: 'U heeft deze offerte geweigerd. Neem gerust opnieuw contact op als uw situatie wijzigt.',
    expired_title: 'Deze offerte is verlopen',
    expired_sub: 'Ze was geldig tot {{date}}. Neem contact op met uw Shyfter-contactpersoon voor een nieuwe.',
    msg_accepted: 'Offerte aanvaard',
    msg_accept_failed: 'Kan de offerte niet aanvaarden',
    msg_refused: 'Offerte geweigerd',
    msg_refuse_failed: 'Kan niet weigeren',
    hero_badge: '🎁 Uw offerte',
    hero_title: 'Uw Shyfter-voorstel op maat',
    valid_until: 'Geldig tot',
    sub_yearly: 'Jaarlijks abonnement',
    sub_monthly: 'Maandelijks abonnement',
    billing_choice_title: 'Kies uw factureringsperiode',
    billing_choice_monthly: 'Maandelijks',
    billing_choice_yearly: 'Jaarlijks (-15%)',
    err_billing_required: 'Kies een factureringsperiode',
    pack: 'Pakket',
    users_available: 'gebruikers beschikbaar',
    users_included: 'inbegrepen',
    users_extra: 'extra',
    per_year_excl_vat: '/jaar excl. btw',
    per_month_excl_vat: '/maand excl. btw',
    equivalent: 'd.w.z.',
    per_month: '/maand',
    features_included_title: 'Inbegrepen in uw pakket',
    see_less: 'Toon minder',
    see_more: 'Toon meer ({{n}})',
    boosters_title: 'Boosters & integraties',
    onboarding_fee: '🚀 Onboarding-kosten',
    one_shot: 'Eenmalig',
    onboarding_pack_label: 'Onboarding-pakket',
    per_unique_excl_vat: '/eenmalig excl. btw',
    cta_accept: 'Deze offerte aanvaarden',
    cta_refuse: 'Offerte weigeren',
    footer_line1: 'Shyfter SA — Boulevard de Waterloo 30, 1000 Brussel',
    footer_line2_pre: 'Een vraag? Neem contact op met uw Shyfter-contactpersoon of mail naar ',
    footer_contact_sales: 'Een vraag? Neem contact op met {{name}} (',
    footer_contact_sales_suffix: ').',
    accept_badge: '✨ Nog één stap',
    accept_title: 'Bevestig uw aanvraag',
    accept_sub_country: 'Selecteer uw land om te beginnen',
    accept_sub_search: 'Vind uw bedrijf in een paar letters',
    accept_sub_form: 'Controleer uw gegevens voor u bevestigt',
    country_BE: 'België',
    country_FR: 'Frankrijk',
    country_LU: 'Luxemburg',
    country_NL: 'Nederland',
    country_DE: 'Duitsland',
    country_ES: 'Spanje',
    country_IT: 'Italië',
    country_CH: 'Zwitserland',
    country_other: 'Ander land',
    back_change_country: '← Land wijzigen',
    search_placeholder: 'Typ de naam van uw bedrijf…',
    err_pappers_not_configured: 'Zoeken niet beschikbaar — vul hieronder handmatig in.',
    err_unsupported_country: 'Land niet ondersteund door de zoekfunctie. Vul handmatig in.',
    err_pappers_generic: 'Zoeken niet beschikbaar. Vul handmatig in.',
    no_results: 'Geen bedrijf gevonden voor "{{q}}".',
    back_change_company: '← Ander bedrijf kiezen',
    field_company: 'Naam van het bedrijf',
    field_first_name: 'Voornaam',
    field_last_name: 'Naam',
    field_email: 'E-mail',
    field_phone: 'Telefoon',
    field_vat: 'BTW-nummer',
    field_address: 'Adres',
    field_zip: 'Postcode',
    field_city: 'Stad',
    field_country: 'Land',
    err_required: 'Verplicht',
    err_invalid_email: 'Ongeldig e-mailadres',
    cancel: 'Annuleren',
    submit_accept: 'Offerte aanvaarden',
    refuse_title: 'Offerte weigeren',
    refuse_badge: '💬 Uw feedback telt',
    refuse_subtitle: 'Help ons uw keuze te begrijpen',
    refuse_intro:
      'Als u wilt, vertel ons waarom deze offerte niet voldoet. Uw feedback helpt ons u beter van dienst te zijn.',
    refuse_reason_label: 'Reden (optioneel)',
    refuse_reason_placeholder: 'Te duur, slechte timing, andere oplossing gekozen...',
    submit_refuse: 'Weigering bevestigen',
  },
  es: {
    loading_error: 'No se pudo cargar esta oferta',
    not_found_title: 'Oferta no encontrada',
    not_found_sub: 'El enlace utilizado parece no ser válido.',
    download_pdf: 'Descargar en PDF',
    accepted_title: '¡Gracias! Su oferta ha sido aceptada.',
    accepted_sub_our_team: 'Nuestro equipo',
    accepted_sub_after:
      'Una vez recibido el pago, nuestro equipo se pondrá en contacto con usted en 24 h para comenzar la implementación.',
    qr_title: '💸 Pague ahora para comenzar la implementación',
    qr_subtitle: 'Escanee este QR con su aplicación bancaria para pagar su presupuesto de onboarding en segundos.',
    qr_iban: 'IBAN',
    qr_bic: 'BIC',
    qr_communication: 'Comunicación',
    qr_beneficiary: 'Beneficiario',
    qr_subtotal: 'Subtotal (sin IVA)',
    qr_vat: 'IVA',
    qr_total: 'Total (con IVA)',
    refused_title: 'Oferta rechazada',
    refused_sub: 'Ha rechazado esta oferta. No dude en contactarnos de nuevo si su situación cambia.',
    expired_title: 'Esta oferta ha expirado',
    expired_sub: 'Era válida hasta el {{date}}. Contacte con su interlocutor Shyfter para generar una nueva.',
    msg_accepted: 'Oferta aceptada',
    msg_accept_failed: 'No se pudo aceptar la oferta',
    msg_refused: 'Oferta rechazada',
    msg_refuse_failed: 'No se pudo rechazar',
    hero_badge: '🎁 Su oferta',
    hero_title: 'Una propuesta Shyfter a medida',
    valid_until: 'Válida hasta el',
    sub_yearly: 'Suscripción anual',
    sub_monthly: 'Suscripción mensual',
    billing_choice_title: 'Elija su periodo de facturación',
    billing_choice_monthly: 'Mensual',
    billing_choice_yearly: 'Anual (-15%)',
    err_billing_required: 'Elija un periodo de facturación',
    pack: 'Pack',
    users_available: 'usuarios disponibles',
    users_included: 'incluidos',
    users_extra: 'extra',
    per_year_excl_vat: '/año sin IVA',
    per_month_excl_vat: '/mes sin IVA',
    equivalent: 'es decir',
    per_month: '/mes',
    features_included_title: 'Incluido en su pack',
    see_less: 'Ver menos',
    see_more: 'Ver más ({{n}})',
    boosters_title: 'Boosters e integraciones',
    onboarding_fee: '🚀 Gastos de onboarding',
    one_shot: 'Pago único',
    onboarding_pack_label: 'Pack de onboarding',
    per_unique_excl_vat: '/único sin IVA',
    cta_accept: 'Aceptar esta oferta',
    cta_refuse: 'Rechazar la oferta',
    footer_line1: 'Shyfter SA — Boulevard de Waterloo 30, 1000 Bruselas',
    footer_line2_pre: '¿Una pregunta? Contacte con su interlocutor Shyfter o escriba a ',
    footer_contact_sales: '¿Una pregunta? Contacte con {{name}} (',
    footer_contact_sales_suffix: ').',
    accept_badge: '✨ Último paso',
    accept_title: 'Confirmemos su aceptación',
    accept_sub_country: 'Seleccione su país para empezar',
    accept_sub_search: 'Encontremos su empresa en pocas letras',
    accept_sub_form: 'Verifique sus datos antes de validar',
    country_BE: 'Bélgica',
    country_FR: 'Francia',
    country_LU: 'Luxemburgo',
    country_NL: 'Países Bajos',
    country_DE: 'Alemania',
    country_ES: 'España',
    country_IT: 'Italia',
    country_CH: 'Suiza',
    country_other: 'Otro país',
    back_change_country: '← Cambiar de país',
    search_placeholder: 'Escriba el nombre de su empresa…',
    err_pappers_not_configured: 'Búsqueda no disponible — rellene manualmente abajo.',
    err_unsupported_country: 'País no soportado por la búsqueda. Rellene manualmente.',
    err_pappers_generic: 'Búsqueda no disponible. Rellene manualmente.',
    no_results: 'No se encontró ninguna empresa para "{{q}}".',
    back_change_company: '← Elegir otra empresa',
    field_company: 'Nombre de la empresa',
    field_first_name: 'Nombre',
    field_last_name: 'Apellido',
    field_email: 'Correo electrónico',
    field_phone: 'Teléfono',
    field_vat: 'N.º IVA',
    field_address: 'Dirección',
    field_zip: 'Código postal',
    field_city: 'Ciudad',
    field_country: 'País',
    err_required: 'Obligatorio',
    err_invalid_email: 'Correo no válido',
    cancel: 'Cancelar',
    submit_accept: 'Aceptar la oferta',
    refuse_title: 'Rechazar la oferta',
    refuse_badge: '💬 Su opinión cuenta',
    refuse_subtitle: 'Ayúdenos a entender su elección',
    refuse_intro:
      'Si lo desea, díganos por qué esta oferta no se adapta a sus necesidades. Su feedback nos ayuda a mejorar.',
    refuse_reason_label: 'Motivo (opcional)',
    refuse_reason_placeholder: 'Demasiado caro, mal momento, otra solución elegida...',
    submit_refuse: 'Confirmar rechazo',
  },
};

const resolveLang = (lang?: string): Lang =>
  lang && (SUPPORTED_LANGS as readonly string[]).includes(lang) ? (lang as Lang) : 'fr';

const tr = (lang: string | undefined, key: string, params?: Record<string, string | number>): string => {
  const lng = resolveLang(lang);
  let s = (STRINGS[lng] as any)[key] ?? (STRINGS.fr as any)[key] ?? key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      s = s.replace(`{{${k}}}`, String(v));
    });
  }
  return s;
};

const formatPrice = (centimes: number, lang?: string) => {
  const locale = LOCALE_FOR_FORMAT[resolveLang(lang)];
  return `${(centimes / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
};

const yearlyFromMonthly = (monthlyCentimes: number): number => Math.round(monthlyCentimes * 12 * 0.85);
const monthlyEquivFromMonthly = (monthlyCentimes: number): number =>
  Math.round(yearlyFromMonthly(monthlyCentimes) / 12);

const isPreviewMode = () => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const val = params.get('preview');
  return val === '1' || val === 'true';
};

const previewQs = (): string => (isPreviewMode() ? '?preview=1' : '');

const logOfferEvent = (hash: string, type: string, payload?: any) => {
  if (isPreviewMode()) return;
  Axios.post(`${API}/${hash}/log${previewQs()}`, { type, payload: payload ?? null }).catch(() => {});
};

const OfferPage: React.FC = () => {
  const { hash } = useParams<{ hash: string }>();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [refuseOpen, setRefuseOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showAllPackFeatures, setShowAllPackFeatures] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');

  const log = (type: string, payload?: any) => logOfferEvent(hash, type, payload);

  useEffect(() => {
    Axios.get(`${API}/${hash}${previewQs()}`)
      .then(({ data }) => {
        setOffer(data.offer);
        if (data.offer?.billing_period === 'yearly' || data.offer?.billing_period === 'monthly') {
          setBillingPeriod(data.offer.billing_period);
        }
        logOfferEvent(hash, 'page_loaded', { status: data.offer?.status, language: data.offer?.language });
      })
      .catch((e) => setError(e?.response?.data?.message ?? tr(undefined, 'loading_error')))
      .finally(() => setLoading(false));
  }, [hash]);

  useEffect(() => {
    const id = 'offer-inter-font';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  if (loading) {
    return (
      <CenterWrap>
        <Spin size="large" />
      </CenterWrap>
    );
  }

  if (error || !offer) {
    return (
      <CenterWrap>
        <Result
          status="404"
          title={tr(undefined, 'not_found_title')}
          subTitle={error || tr(undefined, 'not_found_sub')}
        />
      </CenterWrap>
    );
  }

  const lang = offer.language;

  if (offer.status === 'accepted') {
    return (
      <Page>
        <Container>
          <Result
            status="success"
            icon={<CheckCircleOutlined style={{ color: '#005961' }} />}
            title={tr(lang, 'accepted_title')}
            subTitle={<span>{tr(lang, 'accepted_sub_after')}</span>}
          />
          <DownloadPdfRow>
            <Button
              type="ghost"
              icon={<DownloadOutlined />}
              onClick={() => {
                log('pdf_download_clicked');
                window.open(`${offer.pdf_url}${previewQs()}`, '_blank');
              }}
            >
              {tr(lang, 'download_pdf')}
            </Button>
          </DownloadPdfRow>
          {offer.payment && (
            <QrPaymentCard>
              <QrPaymentLeft>
                <QrPaymentTitle>{tr(lang, 'qr_title')}</QrPaymentTitle>
                <QrPaymentSubtitle>{tr(lang, 'qr_subtitle')}</QrPaymentSubtitle>
                <QrPaymentFields>
                  <div>
                    <QrFieldLabel>{tr(lang, 'qr_beneficiary')}</QrFieldLabel>
                    <QrFieldValue>{offer.payment.beneficiary}</QrFieldValue>
                  </div>
                  <div>
                    <QrFieldLabel>{tr(lang, 'qr_iban')}</QrFieldLabel>
                    <QrFieldValue>{offer.payment.iban}</QrFieldValue>
                  </div>
                  <div>
                    <QrFieldLabel>{tr(lang, 'qr_communication')}</QrFieldLabel>
                    <QrFieldValue>{offer.payment.communication}</QrFieldValue>
                  </div>
                  <div>
                    <QrFieldLabel>{tr(lang, 'qr_bic')}</QrFieldLabel>
                    <QrFieldValue>{offer.payment.bic}</QrFieldValue>
                  </div>
                </QrPaymentFields>
                <QrTotals>
                  <QrTotalRow>
                    <QrTotalLabel>{tr(lang, 'qr_subtotal')}</QrTotalLabel>
                    <QrTotalValue>{offer.payment.sub_total} €</QrTotalValue>
                  </QrTotalRow>
                  <QrTotalRow>
                    <QrTotalLabel>
                      {tr(lang, 'qr_vat')} ({offer.payment.vat_applied ? '21%' : '0%'})
                    </QrTotalLabel>
                    <QrTotalValue>{offer.payment.tax} €</QrTotalValue>
                  </QrTotalRow>
                  <QrGrandTotalRow>
                    <QrTotalLabel>{tr(lang, 'qr_total')}</QrTotalLabel>
                    <QrTotalValue>{offer.payment.amount} €</QrTotalValue>
                  </QrGrandTotalRow>
                </QrTotals>
              </QrPaymentLeft>
              <QrPaymentRight>
                <QrImage src={offer.payment.qr_code_data_uri} alt="QR code SEPA" />
              </QrPaymentRight>
            </QrPaymentCard>
          )}
        </Container>
      </Page>
    );
  }

  if (offer.status === 'refused') {
    return (
      <Page>
        <Container>
          <Result
            status="info"
            icon={<CloseCircleOutlined style={{ color: '#9ca3af' }} />}
            title={tr(lang, 'refused_title')}
            subTitle={tr(lang, 'refused_sub')}
          />
        </Container>
      </Page>
    );
  }

  if (offer.expired) {
    return (
      <Page>
        <Container>
          <Result
            status="warning"
            title={tr(lang, 'expired_title')}
            subTitle={tr(lang, 'expired_sub', { date: offer.expires_at_formatted })}
          />
        </Container>
      </Page>
    );
  }

  const handleAccept = (values: any) => {
    setSubmitting(true);
    Axios.post(`${API}/${hash}/accept${previewQs()}`, { ...values, billing_period: billingPeriod })
      .then(({ data }) => {
        message.success(tr(lang, 'msg_accepted'));
        setAcceptOpen(false);
        setOffer({
          ...offer,
          status: 'accepted',
          accepted_company: values.company,
          accepted_email: values.email,
          payment: data?.payment ?? null,
        });
      })
      .catch((e) => {
        log('accept_failed', { message: e?.response?.data?.message || null, status: e?.response?.status || null });
        message.error(e?.response?.data?.message || tr(lang, 'msg_accept_failed'));
      })
      .finally(() => setSubmitting(false));
  };

  const handleRefuse = (values: any) => {
    setSubmitting(true);
    Axios.post(`${API}/${hash}/refuse${previewQs()}`, values)
      .then(() => {
        message.success(tr(lang, 'msg_refused'));
        setRefuseOpen(false);
        setOffer({ ...offer, status: 'refused' });
      })
      .catch((e) => {
        log('refuse_failed', { message: e?.response?.data?.message || null, status: e?.response?.status || null });
        message.error(e?.response?.data?.message || tr(lang, 'msg_refuse_failed'));
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <Page>
      <Container>
        <Hero>
          <HeroBadge>{tr(lang, 'hero_badge')}</HeroBadge>
          <HeroTitle>{tr(lang, 'hero_title')}</HeroTitle>
          <HeroSubtitle>
            {tr(lang, 'valid_until')} <strong>{offer.expires_at_formatted}</strong>
          </HeroSubtitle>
        </Hero>

        <BillingChoiceWrap>
          <BillingChoiceLabel>{tr(lang, 'billing_choice_title')}</BillingChoiceLabel>
          <BillingChoiceRow>
            <BillingChoiceButton
              type="button"
              $selected={billingPeriod === 'monthly'}
              onClick={() => {
                log('billing_period_switched', { from: billingPeriod, to: 'monthly' });
                setBillingPeriod('monthly');
              }}
            >
              {tr(lang, 'billing_choice_monthly')}
            </BillingChoiceButton>
            <BillingChoiceButton
              type="button"
              $selected={billingPeriod === 'yearly'}
              onClick={() => {
                log('billing_period_switched', { from: billingPeriod, to: 'yearly' });
                setBillingPeriod('yearly');
              }}
            >
              {tr(lang, 'billing_choice_yearly')}
            </BillingChoiceButton>
          </BillingChoiceRow>
        </BillingChoiceWrap>

        <PackCard>
          <PackCardHeader>
            <div>
              <PackCardEyebrow>
                {billingPeriod === 'yearly' ? tr(lang, 'sub_yearly') : tr(lang, 'sub_monthly')}
              </PackCardEyebrow>
              <PackCardTitle>
                {tr(lang, 'pack')} {offer.pack.name}
              </PackCardTitle>
              <PackUsers>
                {offer.total_available_users} {tr(lang, 'users_available')}{' '}
                <em>
                  ({offer.included_users} {tr(lang, 'users_included')}
                  {offer.total_available_users > offer.included_users &&
                    ` + ${offer.total_available_users - offer.included_users} ${tr(lang, 'users_extra')}`}
                  )
                </em>
              </PackUsers>
            </div>
            <PackPriceBlock>
              <PackPrice>
                {billingPeriod === 'yearly'
                  ? formatPrice(yearlyFromMonthly(offer.effective_monthly_centimes), lang)
                  : formatPrice(offer.effective_monthly_centimes, lang)}
              </PackPrice>
              <PackPriceUnit>
                {billingPeriod === 'yearly' ? tr(lang, 'per_year_excl_vat') : tr(lang, 'per_month_excl_vat')}
              </PackPriceUnit>
              {billingPeriod === 'yearly' && (
                <PackPriceEquiv>
                  {tr(lang, 'equivalent')}{' '}
                  {formatPrice(monthlyEquivFromMonthly(offer.effective_monthly_centimes), lang)} {tr(lang, 'per_month')}
                </PackPriceEquiv>
              )}
            </PackPriceBlock>
          </PackCardHeader>

          {offer.pack_features.length > 0 && (
            <FeaturesSection>
              <FeaturesSectionTitle>{tr(lang, 'features_included_title')}</FeaturesSectionTitle>
              <FeaturesGrid>
                {(showAllPackFeatures ? offer.pack_features : offer.pack_features.slice(0, 5)).map((f, i) => (
                  <FeatureItem key={`pack-${i}`}>
                    <CheckOutlined style={{ color: '#10b981', marginRight: 6 }} />
                    {f.title || f.name}
                  </FeatureItem>
                ))}
              </FeaturesGrid>
              {offer.pack_features.length > 5 && (
                <SeeMoreButton
                  type="button"
                  onClick={() => {
                    log(showAllPackFeatures ? 'see_less_features_clicked' : 'see_more_features_clicked', {
                      total: offer.pack_features.length,
                    });
                    setShowAllPackFeatures(!showAllPackFeatures);
                  }}
                >
                  {showAllPackFeatures
                    ? tr(lang, 'see_less')
                    : tr(lang, 'see_more', { n: offer.pack_features.length - 5 })}
                </SeeMoreButton>
              )}
            </FeaturesSection>
          )}

          {offer.extra_features.length > 0 && (
            <FeaturesSection>
              <FeaturesSectionTitle>{tr(lang, 'boosters_title')}</FeaturesSectionTitle>
              <FeaturesGrid>
                {offer.extra_features.map((f, i) => {
                  const monthlyTotal = f.priceCentimes * f.quantity;
                  const isYear = billingPeriod === 'yearly';
                  const displayPrice = isYear ? yearlyFromMonthly(monthlyTotal) : monthlyTotal;
                  const unit = isYear ? tr(lang, 'per_year_excl_vat') : tr(lang, 'per_month');
                  return (
                    <FeatureItem key={`extra-${i}`}>
                      <CheckOutlined style={{ color: '#005961', marginRight: 6 }} />
                      {f.title || f.name}
                      {f.quantity > 1 ? ` × ${f.quantity}` : ''}
                      <FeatureItemPrice>
                        {formatPrice(displayPrice, lang)}
                        {unit}
                      </FeatureItemPrice>
                    </FeatureItem>
                  );
                })}
              </FeaturesGrid>
            </FeaturesSection>
          )}
        </PackCard>

        {offer.onboarding_pack && offer.onboarding_price_centimes != null && offer.onboarding_price_centimes > 0 && (
          <OnboardingCard>
            <OnboardingLeft>
              <OnboardingTitle>
                <RocketOutlined style={{ marginRight: 8 }} />
                {tr(lang, 'onboarding_fee').replace('🚀 ', '')}
                <OnboardingTag>{tr(lang, 'one_shot')}</OnboardingTag>
              </OnboardingTitle>
              <OnboardingMeta>
                {tr(lang, 'onboarding_pack_label')} : <strong>{offer.onboarding_pack_label}</strong>
              </OnboardingMeta>
            </OnboardingLeft>
            <OnboardingRight>
              <OnboardingPrice>{formatPrice(offer.onboarding_price_centimes, lang)}</OnboardingPrice>
              <OnboardingUnit>{tr(lang, 'per_unique_excl_vat')}</OnboardingUnit>
            </OnboardingRight>
          </OnboardingCard>
        )}

        <ActionsBar>
          <AcceptCTA
            type="primary"
            icon={<CheckOutlined />}
            onClick={() => {
              log('accept_clicked');
              setAcceptOpen(true);
            }}
          >
            {tr(lang, 'cta_accept')}
          </AcceptCTA>
          <RefuseLink
            type="button"
            onClick={() => {
              log('refuse_clicked');
              setRefuseOpen(true);
            }}
          >
            <CloseOutlined style={{ marginRight: 6 }} />
            {tr(lang, 'cta_refuse')}
          </RefuseLink>
        </ActionsBar>

        <Footer>
          {tr(lang, 'footer_line1')}
          <br />
          {(() => {
            const sales = offer.sales;
            const fullName = sales ? `${sales.first_name ?? ''} ${sales.last_name ?? ''}`.trim() : '';
            if (sales && sales.email && fullName) {
              const prefix = tr(lang, 'footer_contact_sales', { name: fullName });
              const suffix = tr(lang, 'footer_contact_sales_suffix');
              return (
                <>
                  {prefix}
                  <a href={`mailto:${sales.email}`} onClick={() => log('sales_email_clicked')}>
                    {sales.email}
                  </a>
                  {suffix}
                </>
              );
            }
            return (
              <>
                {tr(lang, 'footer_line2_pre')}
                <a href="mailto:hello@shyfter.co">hello@shyfter.co</a>.
              </>
            );
          })()}
          <FooterSite>
            <a
              href={`https://shyfter.com/${lang === 'es' ? 'en' : lang}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => log('shyfter_site_clicked', { lang: lang === 'es' ? 'en' : lang })}
            >
              shyfter.com/{lang === 'es' ? 'en' : lang}
            </a>
          </FooterSite>
        </Footer>
      </Container>

      <AcceptModal
        visible={acceptOpen}
        onCancel={() => setAcceptOpen(false)}
        onSubmit={handleAccept}
        submitting={submitting}
        hash={hash}
        lang={lang}
        log={log}
      />
      <RefuseModal
        visible={refuseOpen}
        onCancel={() => setRefuseOpen(false)}
        onSubmit={handleRefuse}
        submitting={submitting}
        lang={lang}
        log={log}
      />
    </Page>
  );
};

interface AcceptProps {
  visible: boolean;
  onCancel: () => void;
  onSubmit: (values: any) => void;
  submitting: boolean;
  hash: string;
  lang: string;
  log: (type: string, payload?: any) => void;
}

interface RefuseProps {
  visible: boolean;
  onCancel: () => void;
  onSubmit: (values: any) => void;
  submitting: boolean;
  lang: string;
  log: (type: string, payload?: any) => void;
}

interface PappersCompany {
  id: string;
  company: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  vat: string | null;
  siren?: string | null;
  siret?: string | null;
  numero_entreprise?: string | null;
  company_number?: string | null;
  legal_form?: string | null;
}

const SUPPORTED_COUNTRY_CODES: { code: string; flag: string }[] = [
  { code: 'BE', flag: '🇧🇪' },
  { code: 'FR', flag: '🇫🇷' },
  { code: 'LU', flag: '🇱🇺' },
  { code: 'NL', flag: '🇳🇱' },
  { code: 'DE', flag: '🇩🇪' },
  { code: 'ES', flag: '🇪🇸' },
  { code: 'IT', flag: '🇮🇹' },
  { code: 'CH', flag: '🇨🇭' },
];

const AcceptModal: React.FC<AcceptProps> = ({ visible, onCancel, onSubmit, submitting, hash, lang, log }) => {
  const [form] = Form.useForm();
  const [step, setStep] = useState<'country' | 'search' | 'form'>('country');
  const [country, setCountry] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<PappersCompany[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [lockedFromSearch, setLockedFromSearch] = useState(false);
  const debounceRef = useRef<number | null>(null);
  const closeReasonRef = useRef<string>('overlay');

  useEffect(() => {
    if (!visible) {
      setStep('country');
      setCountry(null);
      setSearchQuery('');
      setResults([]);
      setSearchError(null);
      setLockedFromSearch(false);
      form.resetFields();
      closeReasonRef.current = 'overlay';
    }
  }, [visible, form]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeReasonRef.current = 'escape';
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible]);

  const handleCancel = () => {
    log('accept_cancelled', { via: closeReasonRef.current, step });
    onCancel();
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const pickCountry = (code: string) => {
    log('accept_country_picked', { country: code });
    setLockedFromSearch(false);
    setCountry(code);
    setStep('search');
    log('accept_step_search', { from: 'country' });
    form.setFieldsValue({ country: code });
  };

  const pickOtherCountry = () => {
    log('accept_other_country_picked');
    setLockedFromSearch(false);
    setCountry(null);
    form.setFieldsValue({ country: '' });
    setStep('form');
    log('accept_step_form', { from: 'country', via: 'other_country' });
  };

  const runSearch = (query: string) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const q = query.trim();
    if (!country || q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    setSearchError(null);
    log('accept_company_searched', { q, country });
    Axios.post(`${API}/${hash}/search-company${previewQs()}`, { q, country_code: country })
      .then(({ data }) => {
        setResults(data.results || []);
        if (data.error && (!data.results || data.results.length === 0)) {
          setSearchError(
            data.error === 'pappers_not_configured'
              ? tr(lang, 'err_pappers_not_configured')
              : data.error === 'unsupported_country'
              ? tr(lang, 'err_unsupported_country')
              : tr(lang, 'err_pappers_generic'),
          );
        }
      })
      .catch(() => setSearchError(tr(lang, 'err_pappers_generic')))
      .finally(() => setSearching(false));
  };

  const onSearchChange = (value: string) => {
    setSearchQuery(value);
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    if (value.trim().length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    debounceRef.current = window.setTimeout(() => runSearch(value), 600);
  };

  const pickCompany = (c: PappersCompany) => {
    log('accept_company_picked', { company: c.company, vat: c.vat || c.numero_entreprise, country: c.country });
    setLockedFromSearch(true);
    form.setFieldsValue({
      company: c.company || '',
      vat: c.vat || c.numero_entreprise || '',
      address: c.address || '',
      zip: c.zip || '',
      city: c.city || '',
      country: c.country || country || '',
    });
    setStep('form');
    log('accept_step_form', { from: 'search', via: 'company_picked' });

    const companyNumber = c.company_number || c.siret || c.siren || c.numero_entreprise;
    const companyCountry = c.country || country;
    if (companyNumber && companyCountry) {
      Axios.post(`${API}/${hash}/fetch-company${previewQs()}`, {
        company_number: companyNumber,
        country_code: companyCountry,
      })
        .then(({ data }) => {
          if (data?.company) {
            const full = data.company as PappersCompany;
            form.setFieldsValue({
              company: c.company || full.company || '',
              vat: full.vat || full.numero_entreprise || c.vat || c.numero_entreprise || '',
              address: full.address || c.address || '',
              zip: full.zip || c.zip || '',
              city: full.city || c.city || '',
              country: full.country || c.country || country || '',
            });
            log('accept_company_enriched', {
              company: full.company,
              vat: full.vat,
              legal_form: full.legal_form,
            });
          }
        })
        .catch(() => {
          // silent — keep the form values from the search result
        });
    }
  };

  const goBackTo = (s: 'country' | 'search') => {
    if (s === 'country') {
      log('accept_back_to_country');
    } else {
      log('accept_back_to_search');
    }
    setStep(s);
    setLockedFromSearch(false);
    if (s === 'country') {
      setCountry(null);
      setResults([]);
      setSearchQuery('');
    }
  };

  return (
    <>
      <AcceptModalGlobalStyles />
      <Modal
        visible={visible}
        onCancel={handleCancel}
        title={null}
        footer={null}
        width={680}
        destroyOnClose
        bodyStyle={{ padding: 0 }}
        wrapClassName="offer-accept-modal-wrap"
        closeIcon={
          <span
            onClick={() => {
              closeReasonRef.current = 'close_icon';
            }}
          >
            <CloseOutlined />
          </span>
        }
      >
        <AcceptHero>
          <AcceptHeroBadge>{tr(lang, 'accept_badge')}</AcceptHeroBadge>
          <AcceptHeroTitle>{tr(lang, 'accept_title')}</AcceptHeroTitle>
          <AcceptHeroSubtitle>
            {step === 'country' && tr(lang, 'accept_sub_country')}
            {step === 'search' && tr(lang, 'accept_sub_search')}
            {step === 'form' && tr(lang, 'accept_sub_form')}
          </AcceptHeroSubtitle>
          <AcceptSteps>
            <AcceptStep $active={step === 'country'} $done={step !== 'country'}>
              1
            </AcceptStep>
            <AcceptStepLine $done={step !== 'country'} />
            <AcceptStep $active={step === 'search'} $done={step === 'form'}>
              2
            </AcceptStep>
            <AcceptStepLine $done={step === 'form'} />
            <AcceptStep $active={step === 'form'} $done={false}>
              3
            </AcceptStep>
          </AcceptSteps>
        </AcceptHero>

        <AcceptBody>
          {step === 'country' && (
            <CountryGrid>
              {SUPPORTED_COUNTRY_CODES.map((c) => (
                <CountryCard key={c.code} onClick={() => pickCountry(c.code)}>
                  <CountryFlag>{c.flag}</CountryFlag>
                  <CountryLabel>{tr(lang, `country_${c.code}`)}</CountryLabel>
                </CountryCard>
              ))}
              <CountryCardWide onClick={pickOtherCountry}>
                <CountryFlag>🌍</CountryFlag>
                <CountryLabel>{tr(lang, 'country_other')}</CountryLabel>
              </CountryCardWide>
            </CountryGrid>
          )}

          {step === 'search' && (
            <>
              <BackLink onClick={() => goBackTo('country')}>{tr(lang, 'back_change_country')}</BackLink>
              <SearchBox>
                <Input.Search
                  size="large"
                  autoFocus
                  placeholder={tr(lang, 'search_placeholder')}
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onSearch={runSearch}
                  loading={searching}
                  enterButton
                />
              </SearchBox>
              {searchError && <SearchError>{searchError}</SearchError>}
              {results.length > 0 && (
                <ResultsList>
                  {results.map((r) => (
                    <ResultItem key={r.id} onClick={() => pickCompany(r)}>
                      <ResultMain>
                        <ResultName>{r.company || '—'}</ResultName>
                        <ResultMeta>
                          {[r.vat || r.numero_entreprise, [r.zip, r.city].filter(Boolean).join(' ')]
                            .filter(Boolean)
                            .join(' • ')}
                        </ResultMeta>
                      </ResultMain>
                      <ResultArrow>→</ResultArrow>
                    </ResultItem>
                  ))}
                </ResultsList>
              )}
              {!searching && searchQuery.length >= 2 && results.length === 0 && !searchError && (
                <SearchHint>{tr(lang, 'no_results', { q: searchQuery })}</SearchHint>
              )}
            </>
          )}

          {step === 'form' && (
            <>
              {country && <BackLink onClick={() => goBackTo('search')}>{tr(lang, 'back_change_company')}</BackLink>}
              {!country && <BackLink onClick={() => goBackTo('country')}>{tr(lang, 'back_change_country')}</BackLink>}
              <Form
                form={form}
                layout="vertical"
                onFinish={(values) => {
                  log('accept_submit_attempted', {
                    has_company: !!values.company,
                    has_vat: !!values.vat,
                    country: values.country,
                  });
                  onSubmit(values);
                }}
                requiredMark={false}
              >
                <Form.Item
                  name="company"
                  label={tr(lang, 'field_company')}
                  rules={[{ required: true, message: tr(lang, 'err_required') }]}
                >
                  <Input size="large" disabled={lockedFromSearch} />
                </Form.Item>
                <FormRow>
                  <Form.Item
                    name="first_name"
                    label={tr(lang, 'field_first_name')}
                    rules={[{ required: true, message: tr(lang, 'err_required') }]}
                    style={{ flex: 1 }}
                  >
                    <Input size="large" />
                  </Form.Item>
                  <Form.Item
                    name="last_name"
                    label={tr(lang, 'field_last_name')}
                    rules={[{ required: true, message: tr(lang, 'err_required') }]}
                    style={{ flex: 1 }}
                  >
                    <Input size="large" />
                  </Form.Item>
                </FormRow>
                <FormRow>
                  <Form.Item
                    name="email"
                    label={tr(lang, 'field_email')}
                    rules={[{ required: true, type: 'email', message: tr(lang, 'err_invalid_email') }]}
                    style={{ flex: 1 }}
                  >
                    <Input size="large" />
                  </Form.Item>
                  <Form.Item name="phone" label={tr(lang, 'field_phone')} style={{ flex: 1 }}>
                    <Input size="large" />
                  </Form.Item>
                </FormRow>
                <Form.Item name="vat" label={tr(lang, 'field_vat')}>
                  <Input size="large" placeholder="BE0123456789" disabled={lockedFromSearch} />
                </Form.Item>
                <Form.Item name="address" label={tr(lang, 'field_address')}>
                  <Input size="large" disabled={lockedFromSearch} />
                </Form.Item>
                <FormRow>
                  <Form.Item name="zip" label={tr(lang, 'field_zip')} style={{ width: 160 }}>
                    <Input size="large" disabled={lockedFromSearch} />
                  </Form.Item>
                  <Form.Item name="city" label={tr(lang, 'field_city')} style={{ flex: 1 }}>
                    <Input size="large" disabled={lockedFromSearch} />
                  </Form.Item>
                  <Form.Item
                    name="country"
                    label={tr(lang, 'field_country')}
                    style={{ width: 100 }}
                    initialValue={country ?? ''}
                  >
                    <Input size="large" maxLength={2} disabled={lockedFromSearch || !!country} />
                  </Form.Item>
                </FormRow>
                <SubmitRow>
                  <SubmitCTA
                    type="primary"
                    size="large"
                    htmlType="submit"
                    loading={submitting}
                    icon={<CheckOutlined />}
                  >
                    {tr(lang, 'submit_accept')}
                  </SubmitCTA>
                </SubmitRow>
                <CancelRow>
                  <RefuseLink
                    type="button"
                    onClick={() => {
                      closeReasonRef.current = 'cancel_button';
                      handleCancel();
                    }}
                  >
                    {tr(lang, 'cancel')}
                  </RefuseLink>
                </CancelRow>
              </Form>
            </>
          )}
        </AcceptBody>
      </Modal>
    </>
  );
};

const RefuseModal: React.FC<RefuseProps> = ({ visible, onCancel, onSubmit, submitting, lang, log }) => {
  const [form] = Form.useForm();
  const closeReasonRef = useRef<string>('overlay');

  useEffect(() => {
    if (!visible) {
      closeReasonRef.current = 'overlay';
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeReasonRef.current = 'escape';
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible]);

  const handleCancel = () => {
    log('refuse_cancelled', { via: closeReasonRef.current });
    onCancel();
  };

  return (
    <>
      <RefuseModalGlobalStyles />
      <Modal
        visible={visible}
        onCancel={handleCancel}
        title={null}
        footer={null}
        width={560}
        destroyOnClose
        bodyStyle={{ padding: 0 }}
        wrapClassName="offer-refuse-modal-wrap"
        closeIcon={
          <span
            onClick={() => {
              closeReasonRef.current = 'close_icon';
            }}
          >
            <CloseOutlined />
          </span>
        }
      >
        <RefuseHero>
          <RefuseHeroBadge>{tr(lang, 'refuse_badge')}</RefuseHeroBadge>
          <RefuseHeroTitle>{tr(lang, 'refuse_title')}</RefuseHeroTitle>
          <RefuseHeroSubtitle>{tr(lang, 'refuse_subtitle')}</RefuseHeroSubtitle>
        </RefuseHero>
        <AcceptBody>
          <RefuseIntro>{tr(lang, 'refuse_intro')}</RefuseIntro>
          <Form
            form={form}
            layout="vertical"
            onFinish={(values) => {
              log('refuse_submitted', { has_reason: !!(values.reason && values.reason.trim()) });
              onSubmit(values);
            }}
            requiredMark={false}
          >
            <Form.Item name="reason" label={tr(lang, 'refuse_reason_label')}>
              <Input.TextArea rows={4} placeholder={tr(lang, 'refuse_reason_placeholder')} />
            </Form.Item>
            <SubmitRow>
              <RefuseSubmitCTA danger size="large" htmlType="submit" loading={submitting} icon={<CloseOutlined />}>
                {tr(lang, 'submit_refuse')}
              </RefuseSubmitCTA>
            </SubmitRow>
            <CancelRow>
              <RefuseLink
                type="button"
                onClick={() => {
                  closeReasonRef.current = 'cancel_button';
                  handleCancel();
                }}
              >
                {tr(lang, 'cancel')}
              </RefuseLink>
            </CancelRow>
          </Form>
        </AcceptBody>
      </Modal>
    </>
  );
};

const Page = styled.div`
  min-height: 100vh;
  background: linear-gradient(180deg, #ecfff6 0%, #ffffff 60%);
  color: #1f2c3d;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
`;

const DownloadPdfRow = styled.div`
  display: flex;
  justify-content: center;
  margin: 16px 0 24px;
`;

const Container = styled.div`
  max-width: 880px;
  margin: 0 auto;
  padding: 40px 24px 80px;
`;

const Hero = styled.div`
  text-align: center;
  margin-bottom: 32px;
`;

const HeroBadge = styled.div`
  display: inline-block;
  background: #ecfff6;
  color: #005961;
  padding: 6px 16px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 12px;
`;

const HeroTitle = styled.h1`
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 8px;
  color: #1f2c3d;
`;

const HeroSubtitle = styled.div`
  color: #51657a;
  font-size: 14px;
`;

const PackCard = styled.div`
  background: white;
  border-radius: 16px;
  border: 1px solid #ececec;
  padding: 28px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
`;

const PackCardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
`;

const PackCardEyebrow = styled.div`
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #51657a;
  font-weight: 600;
  margin-bottom: 4px;
`;

const PackCardTitle = styled.h2`
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
  text-transform: capitalize;
`;

const PackUsers = styled.div`
  font-size: 13px;
  color: #51657a;
  em {
    font-style: normal;
    color: #9ca3af;
  }
`;

const PackPriceBlock = styled.div`
  text-align: right;
`;

const PackPrice = styled.div`
  font-size: 28px;
  font-weight: 700;
  color: #1f2c3d;
`;

const PackPriceUnit = styled.div`
  font-size: 12px;
  color: #51657a;
`;

const PackPriceEquiv = styled.div`
  font-size: 11px;
  color: #10b981;
  margin-top: 2px;
  font-weight: 600;
`;

const FeaturesSection = styled.div`
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #f1f1f1;
`;

const FeaturesSectionTitle = styled.div`
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #51657a;
  font-weight: 600;
  margin-bottom: 12px;
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
`;

const FeatureItem = styled.div`
  font-size: 13px;
  color: #374151;
  display: flex;
  align-items: center;
`;

const FeatureItemPrice = styled.span`
  margin-left: auto;
  color: #51657a;
  font-size: 11px;
`;

const SeeMoreButton = styled.button`
  margin-top: 12px;
  background: none;
  border: none;
  color: #005961;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  &:hover {
    text-decoration: underline;
  }
`;

const OnboardingCard = styled.div`
  background: #ecfff6;
  border: 1px solid #005961;
  border-radius: 16px;
  padding: 20px 24px;
  margin-bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
`;

const OnboardingLeft = styled.div``;

const OnboardingTitle = styled.div`
  font-size: 16px;
  font-weight: 700;
  color: #005961;
  display: flex;
  align-items: center;
`;

const OnboardingTag = styled.span`
  background: #005961;
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
  margin-left: 10px;
  text-transform: uppercase;
`;

const OnboardingMeta = styled.div`
  font-size: 13px;
  color: #005961;
  margin-top: 4px;
`;

const OnboardingRight = styled.div`
  text-align: right;
`;

const OnboardingPrice = styled.div`
  font-size: 22px;
  font-weight: 700;
  color: #005961;
`;

const OnboardingUnit = styled.div`
  font-size: 12px;
  color: #005961;
`;

const ActionsBar = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 32px 24px;
  background: white;
  border-radius: 16px;
  border: 1px solid #ececec;
`;

const AcceptCTA = styled(Button)`
  &.ant-btn {
    background: #22ef84;
    border-color: #22ef84;
    color: #005961;
    height: 64px;
    min-width: 320px;
    max-width: 480px;
    width: 100%;
    font-size: 17px;
    font-weight: 600;
    border-radius: 12px;
    padding: 0 32px;
    box-shadow: 0 8px 24px rgba(34, 239, 132, 0.35);
    transition: all 0.2s ease;

    &:hover,
    &:focus {
      background: #1bd976;
      border-color: #1bd976;
      color: #005961;
      transform: translateY(-1px);
      box-shadow: 0 12px 28px rgba(34, 239, 132, 0.45);
    }

    &:active {
      transform: translateY(0);
    }

    .anticon {
      font-size: 18px;
    }
  }
`;

const RefuseLink = styled.button`
  background: none;
  border: none;
  color: #9ca3af;
  font-size: 13px;
  cursor: pointer;
  padding: 4px 8px;
  display: inline-flex;
  align-items: center;

  &:hover {
    color: #51657a;
    text-decoration: underline;
  }
`;

const QrPaymentCard = styled.div`
  background: white;
  border: 1px solid #ececec;
  border-radius: 16px;
  padding: 28px;
  margin: 24px auto 0;
  max-width: 720px;
  display: flex;
  gap: 24px;
  align-items: center;
  flex-wrap: wrap;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
`;

const QrPaymentLeft = styled.div`
  flex: 1;
  min-width: 260px;
`;

const QrPaymentTitle = styled.div`
  font-size: 16px;
  font-weight: 700;
  color: #1f2c3d;
  margin-bottom: 6px;
`;

const QrPaymentSubtitle = styled.div`
  font-size: 13px;
  color: #51657a;
  line-height: 1.5;
  margin-bottom: 16px;
`;

const QrPaymentFields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 14px;
`;

const QrFieldLabel = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #9ca3af;
  font-weight: 600;
  margin-bottom: 2px;
`;

const QrFieldValue = styled.div`
  font-size: 12px;
  color: #1f2c3d;
  font-weight: 600;
  word-break: break-word;
`;

const QrTotals = styled.div`
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #ececec;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const QrTotalRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 13px;
  color: #51657a;
`;

const QrTotalLabel = styled.span``;

const QrTotalValue = styled.span`
  font-weight: 600;
  color: #1f2c3d;
`;

const QrGrandTotalRow = styled(QrTotalRow)`
  margin-top: 2px;
  padding-top: 8px;
  border-top: 1px dashed #e0e0e0;
  font-size: 15px;
  font-weight: 700;
  color: #1f2c3d;

  ${QrTotalLabel} {
    font-weight: 700;
  }
`;

const QrPaymentRight = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #ececec;
  border-radius: 12px;
  padding: 8px;
`;

const QrImage = styled.img`
  width: 180px;
  height: 180px;
  display: block;
`;

const Footer = styled.div`
  text-align: center;
  margin-top: 40px;
  font-size: 12px;
  color: #9ca3af;
  line-height: 1.6;
`;

const FooterSite = styled.div`
  margin-top: 12px;
  a {
    color: #005961;
    font-weight: 600;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
`;

const CenterWrap = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const FormRow = styled.div`
  display: flex;
  gap: 12px;
  & > .ant-form-item {
    margin-bottom: 16px;
  }
`;

const AcceptHero = styled.div`
  background: linear-gradient(135deg, #005961 0%, #00424a 100%);
  color: white;
  padding: 32px 28px 24px;
  text-align: center;
  border-radius: 8px 8px 0 0;
`;

const AcceptHeroBadge = styled.div`
  display: inline-block;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.3px;
  margin-bottom: 10px;
`;

const AcceptHeroTitle = styled.h2`
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
  color: white;
`;

const AcceptHeroSubtitle = styled.div`
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 18px;
`;

const AcceptSteps = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const AcceptStep = styled.div<{ $active: boolean; $done: boolean }>`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background: ${(p) => (p.$active ? 'white' : p.$done ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)')};
  color: ${(p) => (p.$active || p.$done ? '#005961' : 'rgba(255,255,255,0.6)')};
  transition: all 0.2s ease;
`;

const AcceptStepLine = styled.div<{ $done: boolean }>`
  width: 32px;
  height: 2px;
  background: ${(p) => (p.$done ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)')};
`;

const AcceptBody = styled.div`
  padding: 24px 28px 28px;
`;

const BackLink = styled.button`
  background: none;
  border: none;
  color: #51657a;
  font-size: 13px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 14px;

  &:hover {
    color: #005961;
  }
`;

const CountryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
`;

const CountryCard = styled.button`
  background: white;
  border: 1.5px solid #ececec;
  border-radius: 12px;
  padding: 18px 12px;
  cursor: pointer;
  text-align: center;
  transition: all 0.15s ease;

  &:hover {
    border-color: #005961;
    background: #ecfff6;
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(130, 134, 246, 0.15);
  }
`;

const CountryCardWide = styled(CountryCard)`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 16px;

  & > div:first-child {
    font-size: 24px;
    margin-bottom: 0;
  }
`;

const CountryFlag = styled.div`
  font-size: 36px;
  line-height: 1;
  margin-bottom: 8px;
`;

const CountryLabel = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #1f2c3d;
`;

const SearchBox = styled.div`
  margin-bottom: 16px;
`;

const ResultsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 380px;
  overflow-y: auto;
  margin-bottom: 16px;
`;

const ResultItem = styled.button`
  background: white;
  border: 1px solid #ececec;
  border-radius: 10px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: all 0.12s ease;

  &:hover {
    border-color: #005961;
    background: #f5fbf8;
  }
`;

const ResultMain = styled.div`
  flex: 1;
  min-width: 0;
`;

const ResultName = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #1f2c3d;
  margin-bottom: 2px;
`;

const ResultMeta = styled.div`
  font-size: 12px;
  color: #51657a;
`;

const ResultArrow = styled.div`
  color: #005961;
  font-size: 18px;
  font-weight: 600;
`;

const SearchError = styled.div`
  background: #fff7ed;
  color: #c2410c;
  border-radius: 8px;
  padding: 10px 14px;
  margin-bottom: 16px;
  font-size: 13px;
`;

const SearchHint = styled.div`
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
  padding: 20px 0;
`;

const ManualLink = styled.button`
  background: none;
  border: none;
  color: #005961;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 0;
  text-align: center;
  width: 100%;
  margin-top: 8px;

  &:hover {
    text-decoration: underline;
  }
`;

const SubmitRow = styled.div`
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
`;

const CancelRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 12px;
`;

const SubmitCTA = styled(Button)`
  &.ant-btn {
    background: #22ef84;
    border-color: #22ef84;
    color: #005961;
    height: 48px;
    padding: 0 28px;
    font-weight: 600;
    border-radius: 10px;
    box-shadow: 0 4px 14px rgba(34, 239, 132, 0.35);

    &:hover,
    &:focus {
      background: #1bd976;
      border-color: #1bd976;
      color: #005961;
    }
  }
`;

const RefuseHero = styled.div`
  background: linear-gradient(135deg, #1f2c3d 0%, #2e3d52 100%);
  color: white;
  padding: 28px 28px 22px;
  text-align: center;
  border-radius: 8px 8px 0 0;
`;

const RefuseHeroBadge = styled.div`
  display: inline-block;
  background: rgba(255, 255, 255, 0.15);
  color: white;
  padding: 4px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.3px;
  margin-bottom: 10px;
`;

const RefuseHeroTitle = styled.h2`
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: white;
`;

const RefuseHeroSubtitle = styled.div`
  font-size: 13px;
  color: rgba(255, 255, 255, 0.78);
`;

const RefuseIntro = styled.p`
  color: #51657a;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 16px;
`;

const RefuseSubmitCTA = styled(Button)`
  &.ant-btn {
    height: 48px;
    padding: 0 28px;
    font-weight: 600;
    border-radius: 10px;
    box-shadow: 0 4px 14px rgba(239, 68, 68, 0.25);
  }
`;

const BillingChoiceWrap = styled.div`
  background: white;
  border: 1px solid #ececec;
  border-radius: 16px;
  padding: 16px 20px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
`;

const BillingChoiceLabel = styled.div`
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #51657a;
  font-weight: 600;
  flex-shrink: 0;
`;

const BillingChoiceRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  flex: 1;
  min-width: 260px;
`;

const BillingChoiceButton = styled.button<{ $selected: boolean }>`
  border: 1.5px solid ${(p) => (p.$selected ? '#005961' : '#E5E7EB')};
  background: ${(p) => (p.$selected ? '#ECFFF6' : 'white')};
  color: ${(p) => (p.$selected ? '#005961' : '#374151')};
  font-weight: ${(p) => (p.$selected ? 700 : 500)};
  font-size: 14px;
  padding: 14px 18px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s ease;
  position: relative;

  &:hover {
    border-color: #005961;
    background: ${(p) => (p.$selected ? '#ECFFF6' : '#F5FBF8')};
  }
`;

const AcceptModalGlobalStyles = createGlobalStyle`
  .offer-accept-modal-wrap .ant-modal-content {
    border-radius: 8px;
    overflow: hidden;
  }
  .offer-accept-modal-wrap .ant-modal-close {
    color: rgba(255, 255, 255, 0.85);
  }
  .offer-accept-modal-wrap .ant-modal-close:hover,
  .offer-accept-modal-wrap .ant-modal-close:focus {
    color: #ffffff;
  }
  .offer-accept-modal-wrap .ant-modal-close-x {
    color: inherit;
  }
`;

const RefuseModalGlobalStyles = createGlobalStyle`
  .offer-refuse-modal-wrap .ant-modal-content {
    border-radius: 8px;
    overflow: hidden;
  }
  .offer-refuse-modal-wrap .ant-modal-close {
    color: rgba(255, 255, 255, 0.85);
  }
  .offer-refuse-modal-wrap .ant-modal-close:hover,
  .offer-refuse-modal-wrap .ant-modal-close:focus {
    color: #ffffff;
  }
  .offer-refuse-modal-wrap .ant-modal-close-x {
    color: inherit;
  }
`;

export default OfferPage;
