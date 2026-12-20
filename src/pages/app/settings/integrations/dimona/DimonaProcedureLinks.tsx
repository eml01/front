import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { dimonaProcedureLinks } from './procedure';

const ICONS: Record<string, string> = {
  'DIMONA_PROCEDURE.VIDEO': 'icon-right-circled',
  'DIMONA_PROCEDURE.GUIDE': 'icon-doc-text-inv',
  'DIMONA_PROCEDURE.CERTIFICATE': 'icon-download',
  'DIMONA_PROCEDURE.NOSS_LOOKUP': 'icon-search',
};

interface Props {
  /** The modal's accent colour: the links and their icons take it. */
  accent: string;
}

/**
 * The ONSS procedure of the Dimona app a link away — the video, the PDF guide,
 * the Shyfter certificate — and where to look up the ONSS number, as the
 * install email gives them. Self-styled: it sits both on the credentials page
 * and on the centred success page, and must read the same on each.
 */
const DimonaProcedureLinks: React.FC<Props> = ({ accent }) => {
  const { t, i18n } = useTranslation();

  return (
    <Wrapper>
      <span className="procedure-title">{t('DIMONA_PROCEDURE.TITLE')}</span>
      {dimonaProcedureLinks(i18n.language).map((link) => (
        <a
          key={link.key}
          className="procedure-link"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: accent }}
        >
          <span className="procedure-icon" style={{ background: `${accent}14` }}>
            <i className={ICONS[link.key]} />
          </span>
          <span className="procedure-label">{t(link.key)}</span>
          <i className="icon-angle-right procedure-arrow" />
        </a>
      ))}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  width: 100%;
  max-width: 460px;
  margin: 0 auto 24px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: #f8fafc;

  .procedure-title {
    font-size: 12px;
    font-weight: 600;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    padding: 0 2px 2px;
  }

  .procedure-link {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid #eef0f3;
    border-radius: 8px;
    background: #fff;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    transition: border-color 0.15s, box-shadow 0.15s;

    &:hover {
      border-color: currentColor;
      box-shadow: 0 1px 4px rgba(16, 24, 40, 0.06);
    }
  }

  .procedure-icon {
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
  }

  .procedure-label {
    flex: 1;
    color: #1f2937;
  }

  .procedure-arrow {
    flex: none;
    font-size: 12px;
  }
`;

export default DimonaProcedureLinks;
