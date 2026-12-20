import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { forLanguage, integrationMarkOf, markSource } from './marks';
import { AccountingFeature } from './types';

interface Props {
  className?: string;
  feature: Pick<AccountingFeature, 'name' | 'title' | 'logo'>;
  /** The tile's side, in pixels. */
  size?: number;
  /** The ground and letter colours of the fallback, when the feature has no mark and no logo. */
  bgLight: string;
  accent: string;
}

/**
 * A feature's square mark (./marks): the app's own when it has one for the slug — the API's code
 * glyph, or the partner's logo on a tint of its brand —, else the backend's logo, else the
 * title's first letter. Decorative: the title is always written beside it.
 */
const IntegrationMark: React.FC<Props> = ({ className, feature, size = 48, bgLight, accent }) => {
  const { i18n } = useTranslation();
  const mark = integrationMarkOf(feature.name);
  const style = { width: size, height: size };

  if (mark?.kind === 'api') {
    return (
      <div className={`${className} api`} style={style} aria-hidden>
        <svg viewBox="0 0 640 512" width={size * 0.4} height={size * 0.32} fill="#fff">
          <path d="M392.8 1.2c-17-4.9-34.7 5-39.6 22l-128 448c-4.9 17 5 34.7 22 39.6s34.7-5 39.6-22l128-448c4.9-17-5-34.7-22-39.6zm80.6 120.1c-12.5 12.5-12.5 32.8 0 45.3L562.7 256l-89.4 89.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l112-112c12.5-12.5 12.5-32.8 0-45.3l-112-112c-12.5-12.5-32.8-12.5-45.3 0zm-306.7 0c-12.5-12.5-32.8-12.5-45.3 0l-112 112c-12.5 12.5-12.5 32.8 0 45.3l112 112c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L77.3 256l89.4-89.4c12.5-12.5 12.5-32.8 0-45.3z" />
        </svg>
        <span className="label" style={{ color: '#fff' }}>
          API
        </span>
      </div>
    );
  }

  if (mark?.kind === 'image') {
    const src = markSource(mark, feature.logo);
    if (src) {
      const label = mark.label ? forLanguage(mark.label, i18n.language) : null;
      const imgClass = [
        mark.cover ? 'cover' : 'contain',
        mark.white ? 'white' : '',
        !mark.cover && !mark.white ? 'blend' : '',
        label ? 'labelled' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return (
        <div className={className} style={{ ...style, background: mark.background }} aria-hidden>
          <img className={imgClass} src={src} alt="" />
          {label && (
            <span className="label" style={{ color: mark.ink ?? '#fff' }}>
              {label}
            </span>
          )}
        </div>
      );
    }
  }

  return (
    <div className={className} style={{ ...style, background: bgLight }} aria-hidden>
      {feature.logo ? (
        <img className="contain legacy" src={feature.logo} alt="" />
      ) : (
        <span className="letter" style={{ color: accent }}>
          {feature.title?.charAt(0)?.toUpperCase()}
        </span>
      )}
    </div>
  );
};

export default styled(IntegrationMark)`
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;

  &.api {
    gap: 3px;
    background: linear-gradient(135deg, #0d4f3c 0%, #1f7a6a 100%);
  }

  img {
    min-height: 0;
    width: 100%;
    flex: 1;
    &.contain {
      object-fit: contain;
      padding: 7px;
    }
    &.labelled {
      padding: 6px 7px 0;
    }
    &.cover {
      object-fit: cover;
    }
    &.white {
      filter: brightness(0) invert(1);
    }
    &.blend {
      mix-blend-mode: multiply;
    }
    &.legacy {
      width: 66%;
      height: 66%;
      flex: none;
      padding: 0;
    }
  }

  .label {
    font-size: 9px;
    line-height: 1;
    font-weight: 600;
    letter-spacing: 0.06em;
    padding-bottom: 5px;
  }

  .letter {
    font-size: 20px;
    font-weight: 700;
  }
`;
