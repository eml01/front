import { Branding } from '@/pages/public/recruitment/types';
import React from 'react';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { useQueryLanguage } from './hooks/useQueryLanguage';

type Props = {
  branding: Branding;
  children?: React.ReactNode;
  maxWidth?: number;
  className?: string;
};

const PublicRecruitmentLayout: React.FC<Props> = ({ branding, children, maxWidth = 460, className }) => {
  useQueryLanguage();
  return (
    <div className={className}>
      <div
        className="header"
        style={{ background: `linear-gradient(135deg, ${branding.primaryColor}, ${branding.secondaryColor})` }}
      >
        {branding.logoUrl && (
          <div className="logo-badge" style={{ color: branding.primaryColor }}>
            <img className="logo-img" src={branding.logoUrl} alt={branding.name} />
          </div>
        )}
        <div className="company-name">{branding.name}</div>
      </div>
      <div className="content" style={{ maxWidth }}>
        {children}
      </div>
    </div>
  );
};

const PublicRecruitmentLayoutStyled = styled(PublicRecruitmentLayout)`
  min-height: 100vh;
  background: ${colors.blueExtraLight};

  input,
  textarea,
  select,
  .ant-input,
  .ant-select-selection-search-input {
    font-size: 16px;
  }
  padding: 0 0 40px;

  .header {
    color: #fff;
    padding: 28px 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .logo-badge {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    overflow: hidden;
  }

  .logo-img {
    max-width: 100%;
    max-height: 100%;
  }

  .company-name {
    font-weight: 700;
  }

  .content {
    margin: 18px auto;
    padding: 0 16px;
  }
`;

export default PublicRecruitmentLayoutStyled;
