import { Spin } from 'antd';
import Axios from 'axios';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CONTACT_EMAIL, copyFor, formatDate, PackName, termsUrl } from './content';
import { T } from './tokens';

/**
 * Public pricing offer page.
 *
 * Reached from the migration email, with no login: the token in the url is a signed
 * capability scoped to one account (see PricingOfferTokenService in V3). The client reviews
 * the pack that has been prepared for them and can pick a cheaper one. Confirming records
 * the choice as a pending switch, a Customer Success Manager validates it afterwards.
 */

const API = `${process.env.REACT_APP_API_URL}/v3/public/pricing-offer`;

/**
 * Boosters that only exist in Belgium: Dimona, its daily variant and Check In & Out at Work are
 * ONSS obligations with no equivalent elsewhere, so advertising them to a French or Spanish
 * account would be noise.
 *
 * The filter applies to the catalogue row only. A client who IS billed for one still sees it in
 * the recap below, which reads myBoosters and is deliberately not filtered: hiding a line they
 * pay would make their own total stop adding up.
 */
const BELGIUM_ONLY_BOOSTERS = ['dimona', 'daily-dimona', 'check-in-out-at-work'];

/** Packs cheapest first, used to cut the feature breakdown at the offered pack. */
const LADDER: PackName[] = ['clockings', 'basic', 'standard', 'pro'];

/** Official logo, served from the Shyfter website cdn. */
const SHYFTER_LOGO =
  'https://cdn.prod.website-files.com/6937db8705d670e65a031a46/69381244958d911363f9c018_logo-shyfter.svg';

interface ApiPack {
  id: number;
  name: PackName;
  title: string;
  monthlyCentimes: number;
  monthlyFormatted: string;
  yearlyCentimes: number;
  yearlyFormatted: string;
  isDefault: boolean;
}

interface ApiBooster {
  name: string;
  monthlyCentimes: number;
  monthlyFormatted: string;
}

interface Offer {
  company: string;
  firstname: string;
  language: string;
  /** Two-letter ISO code, used to gate the Belgium-only feature. */
  country: string;
  billingPeriod: 'monthly' | 'yearly';
  currentMonthlyCentimes: number | null;
  currentMonthlyFormatted: string;
  effectiveDate: string | null;
  targetPackName: PackName;
  advisedPackName: PackName | null;
  advisedReasons: string[];
  selectedPackName: PackName | null;
  alreadyLive: boolean;
  packs: ApiPack[];
  boosters: ApiBooster[];
  includedUsers: number;
  extraUsersPackPriceCentimes: number;
  myUsers: number | null;
  myExtraUsersPacks: number;
  myBoosters: ApiBooster[];
}

/**
 * Inline styles cannot carry media queries, and this page deliberately has no css-in-js
 * dependency, so the breakpoint is resolved in JS and drives the handful of layout values that
 * actually need to change. 900px because the hero is a two-column layout that stops working
 * well before the phone sizes.
 */
const useNarrow = (breakpoint = 900): boolean => {
  const query = `(max-width: ${breakpoint}px)`;
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (event: MediaQueryListEvent) => setNarrow(event.matches);
    setNarrow(mql.matches);
    // addEventListener is not available on MediaQueryList in older Safari.
    if (mql.addEventListener) {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, [query]);

  return narrow;
};

const Check: React.FC<{ color?: string }> = ({ color }) => (
  <span
    aria-hidden
    style={{
      flex: '0 0 auto',
      marginTop: 4,
      width: 14,
      height: 14,
      borderRadius: '50%',
      border: `2px solid ${color ?? T.greenFlash}`,
    }}
  />
);

const FeatureList: React.FC<{ items: string[]; struck?: string[]; color?: string }> = ({
  items,
  struck,
  color,
}) => (
  <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none', fontSize: 14, fontWeight: 400, lineHeight: 1.5 }}>
    {items.map((item) => (
      <li key={item} style={{ display: 'flex', gap: 9 }}>
        <Check color={color} />
        <span>{item}</span>
      </li>
    ))}
    {(struck ?? []).map((item) => (
      <li key={item} style={{ display: 'flex', gap: 9, opacity: 0.55 }}>
        <Check color={T.fg3} />
        <span style={{ textDecoration: 'line-through' }}>{item}</span>
      </li>
    ))}
  </ul>
);

const PricingOfferPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const narrow = useNarrow();

  const [offer, setOffer] = useState<Offer | null>(null);
  // Language comes from the server, so the page, the mail and the confirmation agree. Before the
  // load, and on an invalid link, there is no account to read it from and English stands in.
  const C = copyFor(offer?.language);
  const U = C.ui;
  const isYearly = offer?.billingPeriod === 'yearly';
  const annualCopy = ({
    fr: { perYear: '/an', reference: 'Équivalent mensuel indicatif', discount: 'Remise annuelle de 15 % incluse', total: 'Total annuel', current: 'Tarif annuel actuel' },
    en: { perYear: '/year', reference: 'Monthly equivalent for reference', discount: '15% annual discount included', total: 'Annual total', current: 'Current annual rate' },
    nl: { perYear: '/jaar', reference: 'Maandequivalent ter referentie', discount: '15% jaarkorting inbegrepen', total: 'Jaartotaal', current: 'Huidig jaartarief' },
    es: { perYear: '/año', reference: 'Equivalente mensual orientativo', discount: 'Descuento anual del 15% incluido', total: 'Total anual', current: 'Tarifa anual actual' },
  } as Record<string, { perYear: string; reference: string; discount: string; total: string; current: string }>)[offer?.language ?? 'fr'] ?? { perYear: '/year', reference: 'Monthly equivalent for reference', discount: '15% annual discount included', total: 'Annual total', current: 'Current annual rate' };
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [picked, setPicked] = useState<PackName | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  // Bumped on every manual pick, so the scroll only fires on a real click and not on
  // the preselection that follows the initial load.
  const [pickSeq, setPickSeq] = useState(0);
  const [highlight, setHighlight] = useState(false);
  const confirmRef = useRef<HTMLDivElement | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  // A pack below the one prepared for this account, chosen but not yet posted: the styled
  // warning is open and holds the choice until the client says which way they go.
  const [downgradeTo, setDowngradeTo] = useState<PackName | null>(null);
  // The hero card holds the price. Once it scrolls away the sticky bar picks the figure up, so
  // the client always has it in view while reading the packs, and never reads it twice at once.
  const heroPriceRef = useRef<HTMLDivElement | null>(null);
  const [heroPriceGone, setHeroPriceGone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Forwarded from the url: a visit opened from the super admin is a check on our side, not a
    // client reading their offer, and it must not move their counters.
    const preview = new URLSearchParams(window.location.search).get('preview');
    Axios.get(`${API}/${token}`, { params: preview ? { preview: 1 } : undefined })
      .then(({ data }) => {
        if (cancelled) {
          return;
        }
        setOffer(data);
        setPicked(data.selectedPackName ?? data.targetPackName ?? 'pro');
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setLoadError(error?.response?.data?.message ?? U.linkUnavailable);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Watches the hero price rather than a scroll offset, so it stays right whatever the copy
  // above it does: a longer paragraph in Dutch moves the card down and a hardcoded threshold
  // would reveal the bar too early. Guarded because the card only exists once the offer loaded,
  // and because a browser without the observer simply keeps the plain bar.
  useEffect(() => {
    const node = heroPriceRef.current;
    if (node === null || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => setHeroPriceGone(!entries[0].isIntersecting),
      { threshold: 0 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [offer]);

  useEffect(() => {
    if (pickSeq === 0 || confirmRef.current === null) {
      return undefined;
    }
    confirmRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlight(true);
    const timer = window.setTimeout(() => setHighlight(false), 2200);
    return () => window.clearTimeout(timer);
  }, [pickSeq]);

  const packsByName = useMemo(() => {
    const map = new Map<PackName, ApiPack>();
    (offer?.packs ?? []).forEach((pack) => map.set(pack.name, pack));
    return map;
  }, [offer]);

  // Everything in the hero follows the pack we offer this account, not a hardcoded pro.
  const targetPackName: PackName = offer?.targetPackName ?? 'pro';
  const targetPack = packsByName.get(targetPackName);
  const pickedPack = picked ? packsByName.get(picked) : undefined;
  // The breakdown must describe the pack we offer, not a pro pack the client will never see.
  const targetIndex = LADDER.indexOf(targetPackName);
  const visibleColumns = C.cumulativeColumns.filter((column) => LADDER.indexOf(column.pack) <= targetIndex);
  const effectiveDateLabel = formatDate(offer?.effectiveDate ?? null, C);
  const tierCentimes = (offer?.myExtraUsersPacks ?? 0) * (offer?.extraUsersPackPriceCentimes ?? 3500);
  const boostersCentimes = (offer?.myBoosters ?? []).reduce((sum, b) => sum + b.monthlyCentimes, 0);
  const money = (centimes: number): string =>
    `${(centimes / 100).toFixed(2).replace('.', ',').replace(/,00$/, '')} €`;
  const yearly = (monthly: number): number => Math.round(monthly * 12 * 0.85);
  const price = (monthly: number): string => money(isYearly ? yearly(monthly) : monthly);
  const reference = (monthly: number): string => `(${money(Math.round(yearly(monthly) / 12))} ${U.perMonth})`;
  const periodLabel = isYearly ? annualCopy.perYear : U.perMonth;
  const extraUsersPrice = `${price(offer?.extraUsersPackPriceCentimes ?? 3500)} ${periodLabel}`;
  const annualExtras = (offer?.myBoosters ?? []).reduce((sum, b) => sum + yearly(b.monthlyCentimes), 0) + yearly(tierCentimes);
  const totalFor = (packMonthly: number): number => isYearly ? yearly(packMonthly) + annualExtras : packMonthly + boostersCentimes + tierCentimes;
  const totalReference = (packMonthly: number): string => `(${money(Math.round(totalFor(packMonthly) / 12))} ${U.perMonth})`;
  const extraUsersTotal = price(tierCentimes);
  const pickedTotal = money(totalFor(pickedPack?.monthlyCentimes ?? 0));
  const hasExtras = boostersCentimes > 0 || tierCentimes > 0;

  // One place for everything the breakpoint changes.
  const L = {
    pageX: narrow ? 20 : 48,
    twoCols: narrow ? '1fr' : 'minmax(0, 1.35fr) minmax(0, 1fr)',
    halfCols: narrow ? '1fr' : 'minmax(0, 1fr) minmax(0, 1fr)',
    boosterCols: narrow ? '1fr' : 'minmax(200px, 260px) 1fr',
    heroPad: narrow ? '32px 24px' : '64px 56px',
    heroGap: narrow ? 28 : 56,
    h1: narrow ? 32 : 52,
    h2: narrow ? 26 : 40,
    price: narrow ? 40 : 56,
    packPrice: narrow ? 32 : 38,
    lead: narrow ? 16 : 18,
  };
  const targetTotal = money(totalFor(targetPack?.monthlyCentimes ?? 0));

  /**
   * Features of a pack, with the Belgium-only line first on Standard. Used by the cumulative
   * breakdown and by the comparison cards, so the two lists cannot drift apart.
   */
  const featuresFor = (pack: PackName): string[] =>
    pack === 'standard' && offer?.country === 'BE'
      ? [C.standardBelgiumFirst, ...C.packFeatures.standard]
      : C.packFeatures[pack];

  /**
   * Posts a pack by name rather than reading the selection, so a one-click acceptance does not
   * depend on a setState that has not flushed yet.
   */
  const postConfirm = useCallback(
    (packName: PackName) => {
      if (confirming) {
        return;
      }
      setPicked(packName);
      setConfirming(true);
      setConfirmError(null);
      Axios.post(`${API}/${token}/confirm`, { packName })
        .then(() => setConfirmed(true))
        .catch((error) => {
          setConfirmError(error?.response?.data?.message ?? U.confirmFailed);
        })
        .finally(() => setConfirming(false));
    },
    [confirming, token, U]
  );

  /**
   * Gate in front of the POST, not in front of the pack cards: the warning fires on the act of
   * taking a lower pack, never while the client is merely comparing. Every confirm path funnels
   * through here, so no route can slip a downgrade past it.
   */
  const confirmPack = useCallback(
    (packName: PackName) => {
      if (LADDER.indexOf(packName) < LADDER.indexOf(targetPackName)) {
        setPicked(packName);
        setDowngradeTo(packName);

        return;
      }
      postConfirm(packName);
    },
    [targetPackName, postConfirm]
  );

  const confirm = useCallback(() => {
    if (picked) {
      confirmPack(picked);
    }
  }, [picked, confirmPack]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: T.white }}>
        <Spin size="large" />
      </div>
    );
  }

  if (loadError || !offer) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 32,
          background: T.white,
          fontFamily: T.fontSans,
          color: T.fg1,
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600, margin: '0 0 12px 0' }}>{U.linkUnavailable}</h1>
          <p style={{ fontSize: 16, fontWeight: 400, color: T.fg2, margin: '0 0 24px 0' }}>{loadError}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            style={{
              display: 'inline-block',
              padding: '13px 24px',
              borderRadius: 999,
              background: T.greenFlash,
              color: T.grey900,
              fontSize: 15,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            {U.contactShyfter}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: T.fontSans, color: T.fg1, background: T.white, minHeight: '100vh' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          padding: `16px ${L.pageX}px`,
          borderBottom: `1px solid ${T.border1}`,
          position: 'sticky',
          top: 0,
          background: 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(14px)',
          zIndex: 20,
        }}
      >
        <img src={SHYFTER_LOGO} alt="Shyfter" style={{ height: 26, width: 'auto', display: 'block' }} />
        {/* The figure the client came for, carried along once the hero card is out of sight.
            Kept in the flow with a fixed opacity switch rather than mounted on scroll, so the
            logo and the link never shift sideways when it appears. The pack name is dropped on
            a narrow screen: the amount is what matters and there is no room for both. */}
        <div
          aria-hidden={!heroPriceGone}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 8,
            minWidth: 0,
            opacity: heroPriceGone ? 1 : 0,
            transform: heroPriceGone ? 'none' : 'translateY(-4px)',
            transition: 'opacity 160ms ease, transform 160ms ease',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {narrow ? null : (
            <span style={{ fontSize: 14, fontWeight: 600, color: T.fg1 }}>
              {C.packLabels[targetPackName]}
            </span>
          )}
          {narrow ? null : <span style={{ fontSize: 14, color: T.border2 }}>·</span>}
          <span style={{ fontSize: 15, fontWeight: 600, color: T.greenDark }}>
            {targetTotal}
          </span>
          <span style={{ fontSize: 13, fontWeight: 400, color: T.fg2 }}>{periodLabel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, fontSize: 14, fontWeight: 400, color: T.fg2 }}>
          <a href="#formules" style={{ color: T.fg1, fontWeight: 600, textDecoration: 'none' }}>
            {U.seePlans}
          </a>
        </div>
      </header>

      {/* Hero: the pack prepared for this account. */}
      <section style={{ padding: `${narrow ? 24 : 48}px ${L.pageX}px 0 ${L.pageX}px` }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            borderRadius: 24,
            overflow: 'hidden',
            background: T.greenDark,
            position: 'relative',
          }}
        >
          <div style={{ position: 'absolute', inset: 0, background: T.heroGradient, pointerEvents: 'none' }} />
          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: L.twoCols,
              gap: L.heroGap,
              alignItems: 'center',
              padding: L.heroPad,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.greenFlash,
                  marginBottom: 20,
                }}
              >
                {effectiveDateLabel ? U.fromDate(effectiveDateLabel) : U.yourNewPlan}
              </div>
              <h1
                style={{
                  fontFamily: T.fontDisplay,
                  fontSize: L.h1,
                  lineHeight: 1.05,
                  letterSpacing: '-0.02em',
                  fontWeight: 600,
                  color: T.white,
                  margin: '0 0 24px 0',
                }}
              >
                {U.heroTitle}
              </h1>
              <p
                style={{
                  fontSize: 18,
                  lineHeight: 1.6,
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.82)',
                  margin: '0 0 20px 0',
                  maxWidth: '58ch',
                }}
              >
                {C.heroIntro(offer.company)} {C.packHeroBlurb[targetPackName]}
              </p>
              <p
                style={{
                  fontSize: 16,
                  lineHeight: 1.6,
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.66)',
                  margin: 0,
                  maxWidth: '58ch',
                }}
              >
                {C.heroWhyNow}
              </p>
            </div>
            <div>
              <div style={{ background: T.white, borderRadius: 20, padding: 32, boxShadow: T.shadow3 }}>
              {/* The pack the client is being moved to, named before it is priced. A card that
                  opens on an amount tells them what it costs before telling them what it is. */}
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.greenDark,
                  marginBottom: 6,
                }}
              >
                {U.yourNewPack}
              </div>
              <div
                style={{
                  fontFamily: T.fontDisplay,
                  fontSize: narrow ? 26 : 30,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.1,
                  color: T.fg1,
                  marginBottom: 10,
                }}
              >
                {U.packTitle(C.packLabels[targetPackName])}
              </div>
              {/* The base pack rate belongs in a sentence, not in a headline. Set as a headline it
                  was the biggest thing on the card while being the one figure the client will
                  never be billed: the amount that matters is the total below. */}
              <div style={{ fontSize: 14, fontWeight: 400, color: T.fg2, lineHeight: 1.6, marginBottom: 20 }}>
                {isYearly ? <>{C.packLabels[targetPackName]} : {price(targetPack?.monthlyCentimes ?? 0)} {periodLabel}<br /><small>{reference(targetPack?.monthlyCentimes ?? 0)}</small></> : U.packBaseBilled(C.packLabels[targetPackName], targetPack ? money(targetPack.monthlyCentimes) : '')}
                {isYearly ? <div>{annualCopy.reference}. {annualCopy.discount}.</div> : null}
              </div>
              {/* What they will actually pay, shown whether or not there are extras: a total that
                  appears on some cards and not others reads as a figure we are hiding. */}
              <div
                ref={heroPriceRef}
                style={{
                  paddingTop: 20,
                  borderTop: `1px solid ${T.border1}`,
                  fontSize: 17,
                  fontWeight: 600,
                  color: T.fg1,
                }}
              >
                {isYearly ? <>{annualCopy.total} : {targetTotal} {annualCopy.perYear}<br /><small>{totalReference(targetPack?.monthlyCentimes ?? 0)}</small><br /><small>{annualCopy.discount}</small></> : U.yourTotalPerMonth(targetTotal)}
              </div>
              {offer.currentMonthlyCentimes ? (
                <div style={{ fontSize: 14, fontWeight: 400, color: T.fg2, marginTop: 6, lineHeight: 1.6 }}>
                  {isYearly ? <>{annualCopy.current} : {money((offer.currentMonthlyCentimes ?? 0) * 12)} {annualCopy.perYear}<br /></> : null}
                  {isYearly ? <>({money(offer.currentMonthlyCentimes ?? 0)} {U.perMonth})</> : U.payingToday(offer.currentMonthlyFormatted)}
                  {hasExtras ? U.optionsIncluded : ''}.
                </div>
              ) : null}
              <div
                style={{
                  display: 'grid',
                  gap: 12,
                  marginTop: 24,
                  paddingTop: 22,
                  borderTop: `1px solid ${T.border1}`,
                  fontSize: 15,
                  fontWeight: 400,
                  color: T.fg1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Check color={T.greenDark} />
                  {U.usersIncludedShort(offer.includedUsers)}
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Check color={T.greenDark} />
                  <span>{U.beyondIncluded(extraUsersPrice)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Check color={T.greenDark} />
                  {C.packHeroScope[targetPackName]}
                </div>
              </div>
              </div>

              {/* Under the card rather than in the left column: the calls to action belong
                  next to the price they act on. */}
              {/* Half each, filling the card width: two equal choices, presented as such. */}
              <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1fr 1fr', gap: 14, marginTop: 20 }}>
                <a
                  href="#inclus"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '14px 20px',
                    borderRadius: 999,
                    background: T.greenFlash,
                    color: T.grey900,
                    fontSize: 15,
                    fontWeight: 600,
                    boxShadow: T.shadowGreen,
                    textDecoration: 'none',
                  }}
                >
                  {U.whatsIncluded}
                </a>
                <a
                  href="#formules"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '14px 20px',
                    borderRadius: 999,
                    background: T.white,
                    color: T.grey900,
                    fontSize: 15,
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  {U.tooExpensive}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What Pro contains, cumulative across tiers. */}
      <section id="inclus" style={{ padding: `${narrow ? 56 : 96}px ${L.pageX}px 0 ${L.pageX}px` }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: T.greenFlash,
              marginBottom: 16,
            }}
          >
            {U.theDetail}
          </div>
          <h2 style={{ fontFamily: T.fontDisplay, fontSize: L.h2, lineHeight: 1.2, fontWeight: 600, margin: '0 0 16px 0' }}>
            {U.everythingIn(C.packLabels[targetPackName])}
          </h2>
          <p style={{ fontSize: 18, lineHeight: 1.6, fontWeight: 400, color: T.fg2, margin: '0 0 48px 0', maxWidth: '70ch' }}>
            {visibleColumns.length > 1 ? U.cumulativeLong : U.cumulativeShort}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20 }}>
            {visibleColumns.map((column, index) => {
              // The last column is what this pack adds on top, so it gets the highlight.
              const isPro = index === visibleColumns.length - 1;
              return (
                <div
                  key={column.pack}
                  style={{
                    border: `1px solid ${isPro ? T.greenDark : T.border1}`,
                    borderRadius: 16,
                    padding: 26,
                    background: isPro ? T.bgTint : undefined,
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4, color: isPro ? T.greenDark : undefined }}>
                    {visibleColumns.length === 1 ? U.thePack(C.packLabels[column.pack]) : column.title}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 400, color: T.fg2, marginBottom: 20 }}>
                    {column.subtitle}
                  </div>
                  <FeatureList
                    items={featuresFor(column.pack)}
                    struck={C.packFeaturesStruck[column.pack]}
                    color={isPro ? T.greenDark : T.greenFlash}
                  />
                </div>
              );
            })}
          </div>

          {/* A client who is happy with what they just read should not have to scroll through
              the comparison grid to say yes. */}
          {!offer.alreadyLive ? (
            <div
              style={{
                marginTop: 40,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 20,
                background: T.bgTint,
                border: `1px solid ${T.greenDark}`,
                borderRadius: 16,
                padding: '26px 28px',
              }}
            >
              <div style={{ maxWidth: '58ch' }}>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6, color: T.greenDark }}>
                  {U.allSuitsYou}
                </div>
                <div style={{ fontSize: 14, fontWeight: 400, color: T.fg2, lineHeight: 1.6 }}>
                  {U.confirmHereAndDone}
                  {effectiveDateLabel ? U.newRateApplies(effectiveDateLabel) : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => confirmPack(targetPackName)}
                disabled={confirming || confirmed}
                style={{
                  border: 0,
                  background: confirmed ? T.greenDark : T.greenFlash,
                  cursor: confirming || confirmed ? 'not-allowed' : 'pointer',
                  padding: '15px 26px',
                  borderRadius: 999,
                  fontFamily: T.fontSans,
                  fontSize: 15,
                  fontWeight: 600,
                  color: confirmed ? T.white : T.grey900,
                  boxShadow: confirmed ? 'none' : T.shadowGreen,
                  whiteSpace: 'nowrap',
                }}
              >
                {confirming
                  ? U.saving
                  : confirmed
                  ? U.recorded
                  : U.confirmSwitchTo(C.packLabels[targetPackName])}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {/* The four packs, where the client can pick a cheaper one. */}
      <section id="formules" style={{ marginTop: narrow ? 56 : 96, padding: `${narrow ? 48 : 88}px ${L.pageX}px`, background: T.bgTint }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ marginBottom: 48 }}>
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.greenDark,
                  marginBottom: 16,
                }}
              >
                {U.ifTooMuch}
              </div>
              <h2 style={{ fontFamily: T.fontDisplay, fontSize: L.h2, lineHeight: 1.2, fontWeight: 600, margin: '0 0 16px 0' }}>
                {U.notUsingAll}
              </h2>
              <p style={{ fontSize: 18, lineHeight: 1.6, fontWeight: 400, color: T.fg2, margin: 0, maxWidth: '62ch' }}>
                {U.compareFour} {U.compareFourTail}
              </p>
            </div>
          </div>

          {offer.advisedPackName ? (
            <div
              style={{
                marginBottom: 24,
                background: T.white,
                border: `1px solid ${T.greenDark}`,
                borderRadius: 16,
                padding: '22px 28px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 20,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ maxWidth: '62ch' }}>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6, color: T.greenDark }}>
                  {U.advisedTitle(C.packLabels[offer.advisedPackName])}
                </div>
                <div style={{ fontSize: 14, fontWeight: 400, color: T.fg2, lineHeight: 1.6 }}>
                  {U.advisedBody(offer.advisedReasons.length > 0 ? ` : ${offer.advisedReasons.join(', ')}` : '')}{' '}
                  {U.advisedTail}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPicked(offer.advisedPackName as PackName);
                  setConfirmed(false);
                  setConfirmError(null);
                  setPickSeq((seq) => seq + 1);
                }}
                style={{
                  border: 0,
                  background: T.greenFlash,
                  cursor: 'pointer',
                  padding: '13px 22px',
                  borderRadius: 999,
                  fontFamily: T.fontSans,
                  fontSize: 14,
                  fontWeight: 600,
                  color: T.grey900,
                  whiteSpace: 'nowrap',
                }}
              >
                {U.choose(C.packLabels[offer.advisedPackName])}
              </button>
            </div>
          ) : null}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20, alignItems: 'stretch' }}>
            {offer.packs.map((pack) => {
              const isTarget = pack.name === targetPackName;
              const isPicked = picked === pack.name;
              return (
                <div
                  key={pack.name}
                  style={{
                    background: isTarget ? T.greenDark : T.white,
                    border: `${isPicked ? 2 : 1}px solid ${
                      isPicked ? T.greenFlash : isTarget ? T.greenDark : T.border1
                    }`,
                    borderRadius: 16,
                    padding: 28,
                    display: 'grid',
                    gridTemplateRows: 'auto auto 1fr auto',
                    gap: 20,
                    color: isTarget ? T.white : undefined,
                    boxShadow: pack.name === 'standard' ? T.shadow2 : undefined,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 20, fontWeight: 600 }}>{C.packLabels[pack.name]}</span>
                      {pack.name === 'standard' && !isTarget ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            padding: '5px 10px',
                            borderRadius: 999,
                            background: T.greenLight2,
                            color: T.greenDark,
                          }}
                        >
                          {U.popular}
                        </span>
                      ) : null}
                      {isTarget ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            padding: '5px 10px',
                            borderRadius: 999,
                            background: T.greenFlash,
                            color: T.grey900,
                          }}
                        >
                          {U.yourPlan}
                        </span>
                      ) : null}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap' }}>
                      <span style={{ fontFamily: T.fontDisplay, fontSize: L.packPrice, fontWeight: 600, letterSpacing: '-0.02em' }}>
                        {price(pack.monthlyCentimes)}
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 400, color: isTarget ? 'rgba(255,255,255,0.72)' : T.fg2 }}>
                        {periodLabel}
                      </span>
                    </div>
                    {isYearly ? <div style={{ fontSize: 12 }}>{reference(pack.monthlyCentimes)}<br />{annualCopy.discount}</div> : null}
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 400,
                        marginTop: 4,
                        color: isTarget ? 'rgba(255,255,255,0.72)' : T.fg3,
                      }}
                    >
                      {U.usersIncludedShort(offer.includedUsers)}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 400,
                      color: isTarget ? 'rgba(255,255,255,0.72)' : T.fg2,
                      lineHeight: 1.5,
                    }}
                  >
                    {C.packIntro[pack.name]}
                  </div>
                  <FeatureList
                    items={featuresFor(pack.name)}
                    struck={C.packFeaturesStruck[pack.name]}
                    color={T.greenFlash}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(pack.name);
                      setConfirmed(false);
                      setConfirmError(null);
                      setPickSeq((seq) => seq + 1);
                    }}
                    style={{
                      border: isTarget ? 0 : `1px solid ${T.border2}`,
                      background: isTarget ? T.greenFlash : T.white,
                      cursor: 'pointer',
                      padding: '13px 20px',
                      borderRadius: 999,
                      fontFamily: T.fontSans,
                      fontSize: 14,
                      fontWeight: 600,
                      color: isTarget ? T.grey900 : T.fg1,
                    }}
                  >
                    {isTarget ? U.stayOn(C.packLabels[pack.name]) : U.choose(C.packLabels[pack.name])}
                  </button>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 28,
              background: T.white,
              border: `1px solid ${T.border1}`,
              borderRadius: 16,
              padding: '22px 28px',
              fontSize: 15,
              fontWeight: 400,
              color: T.fg1,
              lineHeight: 1.6,
            }}
          >
            {U.whateverThePack} <strong style={{ fontWeight: 600 }}>{U.usersIncluded(offer.includedUsers)}</strong>.{' '}
            <strong style={{ fontWeight: 600 }}>{U.beyondCount(extraUsersPrice)}</strong> {U.extraUsersSuffix}
          </div>

          {offer.boosters.length > 0 ? (
            <div
              style={{
                marginTop: 28,
                background: T.white,
                border: `1px solid ${T.border1}`,
                borderRadius: 16,
                padding: '26px 28px',
                display: 'grid',
                gridTemplateColumns: L.boosterCols,
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{U.boostersTitle}</div>
                <div style={{ fontSize: 13, fontWeight: 400, color: T.fg2, lineHeight: 1.5 }}>
                  {U.boostersBlurb}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {offer.boosters
                  .filter(
                    (booster) =>
                      offer.country === 'BE' || !BELGIUM_ONLY_BOOSTERS.includes(booster.name)
                  )
                  .map((booster) => (
                    <span
                      key={booster.name}
                      style={{
                        fontSize: 13,
                        fontWeight: 400,
                        padding: '8px 14px',
                        borderRadius: 999,
                        background: T.bgTint,
                        color: T.greenDark,
                      }}
                    >
                      {C.boosterLabels[booster.name] ?? booster.name}
                      {booster.monthlyCentimes > 0 ? ` · ${price(booster.monthlyCentimes)} ${periodLabel}` : ''}
                      {isYearly && booster.monthlyCentimes > 0 ? <><br /><small>{reference(booster.monthlyCentimes)}</small></> : null}
                    </span>
                  ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Confirmation. Hidden once the switch is live: nothing left to decide here. */}
      {!offer.alreadyLive && pickedPack ? (
        <section style={{ padding: `${narrow ? 48 : 88}px ${L.pageX}px ${narrow ? 56 : 96}px ${L.pageX}px` }}>
          <div
            style={{
              maxWidth: 1200,
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: L.halfCols,
              gap: narrow ? 28 : 56,
              alignItems: 'start',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.greenFlash,
                  marginBottom: 16,
                }}
              >
                {U.changePlan}
              </div>
              <h2 style={{ fontFamily: T.fontDisplay, fontSize: L.h2, lineHeight: 1.2, fontWeight: 600, margin: '0 0 16px 0' }}>
                {U.chooseWeAdjust}
              </h2>
              <p style={{ fontSize: 18, lineHeight: 1.6, fontWeight: 400, color: T.fg2, margin: '0 0 24px 0', maxWidth: '52ch' }}>
                {U.pickThenConfirm}
                {effectiveDateLabel ? U.appliesOn(effectiveDateLabel) : U.nextInvoiceInline}
                {U.noFeesTail}
              </p>
              <div style={{ display: 'grid', gap: 12, fontSize: 15, fontWeight: 400, color: T.fg1 }}>
                {[
                  U.guaranteeNoDataLost,
                  U.guaranteeBoosters,
                  U.guaranteeUsers(extraUsersPrice),
                  U.guaranteeRevert,
                ].map((line) => (
                  <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Check color={T.greenDark} />
                    {line}
                  </div>
                ))}
              </div>
            </div>
            <div
              ref={confirmRef}
              style={{ background: T.grey50, border: `1px solid ${T.border1}`, borderRadius: 20, padding: 32 }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.fg2,
                  marginBottom: 18,
                }}
              >
                {U.recap}
              </div>
              {isYearly ? <p>{annualCopy.discount}</p> : null}
              {/* Line by line, because the pack price alone is not what the client will pay. */}
              <div style={{ display: 'grid', gap: 10, paddingBottom: 16, borderBottom: `1px solid ${T.border1}` }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
                  <span style={{ fontSize: 15 }}>
                    {U.packWithUsers(C.packLabels[pickedPack.name], offer.includedUsers)}
                  </span>
                  <span style={{ fontSize: 15, whiteSpace: 'nowrap' }}>{price(pickedPack.monthlyCentimes)}</span>
                </div>
                {offer.myBoosters.map((booster) => (
                  <div
                    key={booster.name}
                    style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}
                  >
                    <span style={{ fontSize: 15 }}>{C.boosterLabels[booster.name] ?? booster.name}</span>
                    <span style={{ fontSize: 15, whiteSpace: 'nowrap' }}>{price(booster.monthlyCentimes)}</span>
                  </div>
                ))}
                {offer.myExtraUsersPacks > 0 ? (
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
                    <span style={{ fontSize: 15 }}>
                      {U.usersTiers(offer.myUsers ?? 0, offer.myExtraUsersPacks, offer.includedUsers)}
                    </span>
                    <span style={{ fontSize: 15, whiteSpace: 'nowrap' }}>{extraUsersTotal}</span>
                  </div>
                ) : null}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 16,
                    paddingTop: 10,
                    borderTop: `1px solid ${T.border1}`,
                  }}
                >
                  <span style={{ fontSize: 20, fontWeight: 600 }}>{isYearly ? annualCopy.total : U.monthlyTotal}</span>
                  <span style={{ fontSize: 20, fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {pickedTotal} {periodLabel}
                    {isYearly ? <><br /><small>{totalReference(pickedPack?.monthlyCentimes ?? 0)}</small></> : null}
                  </span>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 16,
                  padding: '16px 0',
                  borderBottom: `1px solid ${T.border1}`,
                  fontSize: 14,
                  fontWeight: 400,
                  color: T.fg2,
                }}
              >
                <span>{U.effectiveFrom}</span>
                <span style={{ color: T.fg1, textAlign: 'right' }}>
                  {effectiveDateLabel ? U.firstInvoiceFrom(effectiveDateLabel) : U.nextInvoice}
                </span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 400, color: T.fg2, lineHeight: 1.6, padding: '16px 0 24px 0' }}>
                {confirmError
                  ? confirmError
                  : confirmed
                  ? U.requestRecordedLong
                  : U.byConfirming(
                      C.packLabels[pickedPack.name],
                      effectiveDateLabel ? U.appliedOn(effectiveDateLabel) : ''
                    )}
              </div>
              <button
                type="button"
                onClick={confirm}
                disabled={confirmed || confirming}
                style={{
                  width: '100%',
                  border: 0,
                  padding: '15px 24px',
                  borderRadius: 999,
                  fontFamily: T.fontSans,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: confirmed || confirming ? 'not-allowed' : 'pointer',
                  background: confirmed ? T.greenDark : highlight ? T.greenFlashHighlight : T.greenFlash,
                  color: confirmed ? T.white : T.grey900,
                  boxShadow: highlight && !confirmed ? `0 0 0 6px ${T.greenFlashRing}` : 'none',
                  transform: highlight && !confirmed ? 'scale(1.015)' : 'none',
                  transition: 'background 220ms ease, box-shadow 220ms ease, transform 220ms ease',
                }}
              >
                {confirming
                  ? U.saving
                  : confirmed
                  ? U.requestSent
                  : U.confirmSwitch(C.packLabels[pickedPack.name])}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {offer.alreadyLive ? (
        <section style={{ padding: `${narrow ? 32 : 48}px ${L.pageX}px ${narrow ? 56 : 96}px ${L.pageX}px` }}>
          <div
            style={{
              maxWidth: 1200,
              margin: '0 auto',
              background: T.grey50,
              border: `1px solid ${T.border1}`,
              borderRadius: 20,
              padding: 32,
              fontSize: 16,
              fontWeight: 400,
              color: T.fg1,
            }}
          >
            {U.alreadyActive}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: T.greenDark }}>
              {CONTACT_EMAIL}
            </a>
            .
          </div>
        </section>
      ) : null}

      {/* Confirmation overlay. */}
      {confirmed ? (
        <div style={{ position: 'fixed', inset: 0, zIndex: 60, overflow: 'auto', background: T.greenDark }}>
          <div style={{ position: 'absolute', inset: 0, background: T.heroGradient, pointerEvents: 'none' }} />
          <div style={{ position: 'relative', minHeight: '100%', display: 'grid', placeItems: 'center', padding: `${narrow ? 40 : 64}px ${L.pageX}px` }}>
            <div style={{ maxWidth: 720, textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: T.greenFlash,
                  marginBottom: 20,
                }}
              >
                {U.requestRecorded}
              </div>
              <h2
                style={{
                  fontFamily: T.fontDisplay,
                  fontSize: L.h1,
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em',
                  fontWeight: 600,
                  color: T.white,
                  margin: '0 0 24px 0',
                }}
              >
                {U.thanksSoon}
              </h2>
              <p
                style={{
                  fontSize: 18,
                  lineHeight: 1.6,
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.82)',
                  margin: '0 auto 16px auto',
                  maxWidth: '56ch',
                }}
              >
                {U.csmValidates}
              </p>
              <p
                style={{
                  fontSize: 18,
                  lineHeight: 1.6,
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.82)',
                  margin: '0 auto 40px auto',
                  maxWidth: '56ch',
                }}
              >
                {U.cantWait}
              </p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                <a
                  href="https://v3-app.shyfter.co/"
                  style={{
                    display: 'inline-block',
                    padding: '14px 26px',
                    borderRadius: 999,
                    background: T.greenFlash,
                    color: T.grey900,
                    fontSize: 15,
                    fontWeight: 600,
                    boxShadow: T.shadowGreen,
                    textDecoration: 'none',
                  }}
                >
                  {U.openShyfter}
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmed(false)}
                  style={{
                    border: '1px solid rgba(255,255,255,0.28)',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: '14px 26px',
                    borderRadius: 999,
                    fontFamily: T.fontSans,
                    fontSize: 15,
                    fontWeight: 600,
                    color: T.white,
                  }}
                >
                  {U.backToPlans}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <footer style={{ borderTop: `1px solid ${T.border1}`, padding: `28px ${L.pageX}px` }}>
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            flexWrap: 'wrap',
            fontSize: 13,
            fontWeight: 400,
            color: T.fg2,
          }}
        >
          <span>
            {U.vatFooter(effectiveDateLabel ? ` ${U.fromDate(effectiveDateLabel).toLowerCase()}` : '')}
          </span>
          <a
            href={termsUrl(offer.language, offer.country)}
            target="_blank"
            rel="noreferrer"
            style={{ color: T.fg2, textDecoration: 'underline' }}
          >
            {U.terms}
          </a>
        </div>
      </footer>

      {/* The downgrade warning, in the page's own style rather than a browser confirm: it names
          what the client stands to lose, feature by feature, before the choice is posted. The
          feature lists are cumulative, so everything between the picked pack and the prepared one
          is on the table. Closing it keeps the lower pack selected but posts nothing. */}
      {downgradeTo ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDowngradeTo(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            background: 'rgba(15, 34, 41, 0.55)',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: 'min(480px, 100%)',
              background: T.white,
              borderRadius: 20,
              boxShadow: T.shadow3,
              padding: narrow ? '28px 22px' : '36px 32px',
              fontFamily: T.fontSans,
              color: T.fg1,
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 10 }}>
              {U.downgradeTitle(C.packLabels[downgradeTo])}
            </div>
            <p style={{ margin: '0 0 14px 0', fontSize: 15, lineHeight: 1.6, color: T.fg2 }}>
              {U.downgradeBody(C.packLabels[targetPackName], C.packLabels[downgradeTo])}
            </p>
            <ul
              style={{
                margin: '0 0 22px 0',
                padding: '14px 16px',
                listStyle: 'none',
                background: T.grey50,
                borderRadius: 12,
                maxHeight: 190,
                overflowY: 'auto',
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {LADDER.slice(LADDER.indexOf(downgradeTo) + 1, LADDER.indexOf(targetPackName) + 1)
                .flatMap((pack) => featuresFor(pack))
                .map((feature) => (
                  <li key={feature} style={{ display: 'flex', gap: 8, padding: '3px 0' }}>
                    <span aria-hidden style={{ color: '#D92D20', fontWeight: 600 }}>&minus;</span>
                    <span>{feature}</span>
                  </li>
                ))}
            </ul>
            <div style={{ display: 'grid', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setPicked(targetPackName);
                  setDowngradeTo(null);
                }}
                style={{
                  padding: '13px 24px',
                  borderRadius: 999,
                  border: 'none',
                  background: T.greenFlash,
                  color: T.grey900,
                  fontFamily: T.fontSans,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {U.downgradeKeep(C.packLabels[targetPackName])}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDowngradeTo(null);
                  postConfirm(downgradeTo);
                }}
                style={{
                  padding: '12px 24px',
                  borderRadius: 999,
                  border: `1px solid ${T.border2}`,
                  background: T.white,
                  color: T.fg2,
                  fontFamily: T.fontSans,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {U.downgradeGo(C.packLabels[downgradeTo])}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default PricingOfferPage;
