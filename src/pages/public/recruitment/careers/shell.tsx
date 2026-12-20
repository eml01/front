import Icon from '@/components/icon/Icon';
import { PublicCareersConfig } from '@/pages/public/recruitment/api';
import { PublicJob } from '@/pages/public/recruitment/types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';

export const LANGS = ['fr', 'nl', 'en', 'es'];

// Mix a hex color with white; ratio 0 -> white, 1 -> the color itself.
export const tint = (hex: string, ratio: number): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#ECFFF6';
  const mix = (i: number) => {
    const c = parseInt(m[1].slice(i * 2, i * 2 + 2), 16);
    return Math.round(255 + (c - 255) * ratio);
  };
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
};

export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

export const InterFont = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap');
`;

export type PageBranding = {
  brand: string;
  brandSoft: string;
  accent: string;
  ink: string;
  dark: string;
  pageBg: string | null;
  companyName: string;
  logoUrl: string | null;
  legalUrl: string | null;
  privacyUrl: string | null;
  countryCode: string | null;
};

// The "powered by Shyfter" link goes to the marketing site of the company's
// own market when we have one, and to the international site otherwise.
export const shyfterSiteUrl = (countryCode?: string | null, language?: string | null): string => {
  const country = (countryCode ?? '').toUpperCase();
  const lang = (language ?? '').slice(0, 2).toLowerCase();
  if (country === 'FR') return 'https://shyfter.com/fr-fr';
  if (country === 'BE' && (lang === 'fr' || lang === 'nl')) return `https://shyfter.com/${lang}-be`;
  return 'https://shyfter.com';
};

// Branding for the public shell: careers config first, the job's department
// as fallback when the config could not be loaded. Every color of the careers
// settings maps to a page role: primary drives CTAs/links, accent the small
// highlights, secondary the dark surfaces, background the page canvas and
// text the ink.
export const pageBranding = (config: PublicCareersConfig | null, job?: PublicJob | null): PageBranding => {
  const brand = config?.primaryColor ?? '#005961';
  return {
    brand,
    brandSoft: tint(brand, 0.08),
    accent: config?.accentColor ?? '#22EF84',
    ink: config?.textColor ?? '#1F2C3D',
    dark: config?.secondaryColor ?? '#1F2C3D',
    pageBg: config?.backgroundColor ?? null,
    companyName: config?.companyName || job?.department?.name || '',
    logoUrl: config?.logoUrl ?? job?.department?.logoUrl ?? null,
    legalUrl: config?.legalUrl ?? null,
    privacyUrl: config?.privacyUrl ?? null,
    countryCode: config?.countryCode ?? null,
  };
};

// Inline CSS variables for a public page root.
export const brandVars = (branding: PageBranding): React.CSSProperties =>
  ({
    '--brand': branding.brand,
    '--brand-soft': branding.brandSoft,
    '--accent': branding.accent,
    '--ink': branding.ink,
    '--brand-dark': branding.dark,
    ...(branding.pageBg ? { background: branding.pageBg } : {}),
  } as React.CSSProperties);

export const LogoTile: React.FC<{ branding: PageBranding; size: 'header' | 'hero' | 'footer' }> = ({
  branding,
  size,
}) =>
  branding.logoUrl ? (
    <img className={`logo-img size-${size}`} src={branding.logoUrl} alt={branding.companyName} />
  ) : (
    <span className={`logo-initials size-${size}`}>{initialsOf(branding.companyName || 'S')}</span>
  );

type TopbarProps = {
  branding: PageBranding;
  ctaLabel?: string;
  onCta?: () => void;
  onHome?: () => void;
};

export const PublicTopbar: React.FC<TopbarProps> = ({ branding, ctaLabel, onCta, onHome }) => {
  const { i18n } = useTranslation('recruitment');
  const history = useHistory();
  const location = useLocation();
  const currentLang = i18n.language.slice(0, 2);

  // The chosen language lives in the URL (?lng=xx) so a refresh or a shared
  // link keeps it; useQueryLanguage picks it up and applies it to i18n.
  const setLang = (lng: string) => {
    i18n.changeLanguage(lng);
    const params = new URLSearchParams(location.search);
    params.set('lng', lng);
    history.replace({ pathname: location.pathname, search: params.toString() });
  };

  return (
    <div className="topbar">
      <div className="topbar-inner">
        <div
          className={`topbar-identity${onHome ? ' clickable' : ''}`}
          role={onHome ? 'button' : undefined}
          tabIndex={onHome ? 0 : undefined}
          onClick={onHome}
          onKeyDown={(e) => {
            if (onHome && (e.key === 'Enter' || e.key === ' ')) onHome();
          }}
        >
          <span className="logo-tile size-header">
            <LogoTile branding={branding} size="header" />
          </span>
          <span className="topbar-name">{branding.companyName}</span>
        </div>
        <div className="topbar-spacer" />
        <span className="lang-switch">
          {LANGS.map((lng, i) => (
            <React.Fragment key={lng}>
              {i > 0 && <span className="lang-sep"> · </span>}
              <span
                className={`lang-code${currentLang === lng ? ' active' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => setLang(lng)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setLang(lng);
                }}
              >
                {lng.toUpperCase()}
              </span>
            </React.Fragment>
          ))}
        </span>
        {ctaLabel && onCta && (
          <button type="button" className="topbar-cta" onClick={onCta}>
            {ctaLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export const PublicFooter: React.FC<{ branding: PageBranding }> = ({ branding }) => {
  const { t, i18n } = useTranslation('recruitment');
  // The language being read, not the account's: a visitor who switched the
  // page to Dutch is sent to the Dutch site.
  const siteUrl = shyfterSiteUrl(branding.countryCode, i18n.language);
  return (
    <div className="public-footer">
      <div className="footer-links">
        {branding.legalUrl && (
          <a href={branding.legalUrl} target="_blank" rel="noreferrer">
            {t('PUBLIC_COMPANY.LEGAL')}
          </a>
        )}
        {branding.privacyUrl && (
          <a href={branding.privacyUrl} target="_blank" rel="noreferrer">
            {t('PUBLIC_COMPANY.PRIVACY')}
          </a>
        )}
      </div>
      {/* SEO anchor: the link text carries the product keywords, only the
          Shyfter part of the sentence is linked. */}
      <span className="footer-powered">
        {t('PUBLIC_COMPANY.POWERED_BY_PREFIX')}
        <a href={siteUrl} target="_blank" rel="noreferrer">
          {t('PUBLIC_COMPANY.POWERED_BY_LINK')}
        </a>
      </span>
      <a
        className="footer-linkedin"
        href="https://www.linkedin.com/company/shyfter-co/"
        target="_blank"
        rel="noreferrer"
        aria-label="Shyfter LinkedIn"
      >
        <Icon icon={['fab', 'linkedin']} />
      </a>
    </div>
  );
};

// Shared base styles for every public careers surface: brand variables come in
// through the inline style of the page root ("--brand", "--brand-soft").
export const PublicShellStyles = styled.div`
  --brand: #005961;
  --brand-soft: #ecfff6;
  --accent: #22ef84;
  --ink: #1f2c3d;
  --brand-dark: #1f2c3d;
  min-height: 100vh;
  background: #ffffff;
  color: var(--ink);
  font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;

  a {
    color: var(--brand);
    text-decoration: none;
  }

  /* Any field under 16px makes iOS Safari zoom in on focus and stay zoomed. */
  input,
  textarea,
  select,
  .ant-input,
  .ant-select-selection-search-input {
    font-size: 16px;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 60;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(14px);
    border-bottom: 1px solid #e2e7ee;
  }

  .topbar-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 12px clamp(16px, 4vw, 32px);
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .topbar-identity {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;

    &.clickable {
      cursor: pointer;
    }
  }

  .logo-tile {
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex: none;
    background: var(--brand);
    color: #ffffff;

    &.size-header {
      width: 38px;
      height: 38px;
      border-radius: 11px;
    }

    &.size-hero {
      width: clamp(76px, 18vw, 104px);
      height: clamp(76px, 18vw, 104px);
      border-radius: clamp(17px, 4vw, 22px);
      background: #ffffff;
      color: var(--brand);
      box-shadow: 0 12px 32px rgba(31, 44, 61, 0.22);
      margin-bottom: 22px;
    }

    &.size-footer {
      width: 30px;
      height: 30px;
      border-radius: 9px;
    }
  }

  .logo-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #ffffff;
  }

  .logo-initials {
    font-weight: 600;
    letter-spacing: -0.02em;

    &.size-header {
      font-size: 14px;
    }

    &.size-hero {
      font-size: clamp(22px, 5vw, 30px);
    }

    &.size-footer {
      font-size: 11px;
    }
  }

  .topbar-name {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .topbar-spacer {
    flex: 1;
  }

  .lang-switch {
    font-size: 13px;
    font-weight: 500;
    color: #51657a;
    white-space: nowrap;
  }

  .lang-code {
    cursor: pointer;

    &.active {
      color: var(--ink);
      font-weight: 600;
    }
  }

  .topbar-cta {
    padding: 10px clamp(13px, 3vw, 20px);
    border: none;
    border-radius: 999px;
    background: var(--brand);
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    white-space: nowrap;
  }

  .public-footer {
    max-width: 1120px;
    margin: 56px auto 0;
    padding: 28px clamp(16px, 4vw, 32px) 64px;
    border-top: 1px solid #e2e7ee;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
  }

  .footer-links {
    flex: 1;
    display: flex;
    gap: 20px;
    font-size: 13px;
    font-weight: 500;

    a {
      color: #51657a;

      &:hover {
        color: var(--brand);
      }
    }
  }

  .footer-powered {
    font-size: 12px;
    font-weight: 400;
    color: #98a2b3;

    a {
      color: inherit;
      text-decoration: underline;

      &:hover {
        color: var(--brand);
      }
    }
  }

  .footer-linkedin {
    color: #51657a;
    font-size: 16px;
    display: inline-flex;

    &:hover {
      color: var(--brand);
    }
  }

  .job-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .job-card {
    border: 1px solid #e2e7ee;
    border-radius: 16px;
    padding: clamp(18px, 4vw, 24px) clamp(18px, 4vw, 26px);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
    cursor: pointer;
    background: #ffffff;
    transition: box-shadow 0.15s ease, border-color 0.15s ease;

    &:hover {
      box-shadow: 0 8px 24px rgba(31, 44, 61, 0.1);
      border-color: #d6dee7;
    }
  }

  .job-card-body {
    flex: 1;
    min-width: 240px;
  }

  .job-card-title {
    font-size: clamp(17px, 2.6vw, 19px);
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .job-card-meta {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin-top: 7px;
  }

  .job-card-teaser {
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: #51657a;
    margin: 12px 0 0;
    max-width: 64ch;
  }

  .job-card-cta {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--brand);
    flex: none;
  }

  .job-card-arrow {
    font-size: 11px;
  }

  .no-jobs {
    border: 1px dashed #d6dee7;
    border-radius: 16px;
    padding: 24px;
    color: #51657a;
    font-weight: 400;
  }
`;
