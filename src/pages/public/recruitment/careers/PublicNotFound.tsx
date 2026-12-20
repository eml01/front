import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { InterFont, PublicShellStyles } from './shell';

// Friendly dead end for /companies/<unknown-slug> and bad departmentId links.
const PublicNotFound: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  return (
    <NotFoundRoot className={className}>
      <InterFont />
      <div className="nf-wrap">
        <div className="nf-code">404</div>
        <h1 className="nf-title">{t('PUBLIC.NOT_FOUND_TITLE')}</h1>
        <p className="nf-text">{t('PUBLIC.NOT_FOUND_BODY')}</p>
        <a className="nf-cta" href="https://shyfter.com" target="_blank" rel="noreferrer">
          {t('PUBLIC.NOT_FOUND_CTA')}
        </a>
      </div>
    </NotFoundRoot>
  );
};

const NotFoundRoot = styled(PublicShellStyles)`
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f6f8fa;

  .nf-wrap {
    background: #ffffff;
    border-radius: 24px;
    padding: clamp(32px, 8vw, 56px) clamp(24px, 6vw, 48px);
    margin: 24px;
    max-width: 480px;
    text-align: center;
    box-shadow: 0 12px 32px rgba(31, 44, 61, 0.08);
  }

  .nf-code {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.1em;
    color: #98a2b3;
  }

  .nf-title {
    font-size: clamp(22px, 5vw, 28px);
    font-weight: 600;
    letter-spacing: -0.01em;
    margin: 10px 0 0;
  }

  .nf-text {
    font-size: 15px;
    font-weight: 400;
    line-height: 1.6;
    color: #51657a;
    margin: 12px 0 0;
  }

  .nf-cta {
    display: inline-block;
    margin-top: 24px;
    padding: 12px 24px;
    border-radius: 999px;
    background: var(--brand, #005961);
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;

    &:hover {
      color: #ffffff;
      opacity: 0.9;
    }
  }
`;

export default PublicNotFound;
