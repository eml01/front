import { Panel } from '@/pages/app/team/recruitment/components';
import { PublicJob } from '@/pages/public/recruitment/types';
import { NEUTRAL_BRANDING } from '../api';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { salaryLabel } from '../utils/salaryLabel';

type Props = {
  job: PublicJob;
  style?: React.CSSProperties;
  className?: string;
};

const CompanyJobHeader: React.FC<Props> = ({ job, style, className }) => {
  const { t } = useTranslation('recruitment');
  const companyName = job.department?.name ?? NEUTRAL_BRANDING.name;
  const logoUrl = job.department?.logoUrl ?? NEUTRAL_BRANDING.logoUrl;
  const salary = salaryLabel(job);

  return (
    <Panel padding="22px 24px" style={style} className={className}>
      <div className="header-row">
        {logoUrl && (
          <div className="logo-box">
            <img className="logo-img" src={logoUrl} alt={companyName} />
          </div>
        )}
        <div className="text-col">
          <div className="company-label">{companyName}</div>
          <h1 className="job-title">{job.title}</h1>
          <div className="meta-line">
            {job.employmentTypes.map((e) => t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`, e)).join(', ')}
            {salary ? ` · ${salary}` : ''}
            {` · ${t(`WORK_MODE.${job.workMode.toUpperCase()}`, job.workMode)}`}
          </div>
        </div>
      </div>
    </Panel>
  );
};

const CompanyJobHeaderStyled = styled(CompanyJobHeader)`
  .header-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .logo-box {
    width: 56px;
    height: 56px;
    border-radius: 12px;
    background: #fff;
    border: 1px solid ${colors.greyLight};
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex-shrink: 0;
  }

  .logo-img {
    max-width: 100%;
    max-height: 100%;
  }

  .text-col {
    min-width: 0;
  }

  .company-label {
    font-size: 12px;
    font-weight: 800;
    color: ${colors.grey};
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .job-title {
    font-size: 24px;
    font-weight: 800;
    margin: 2px 0 6px;
  }

  .meta-line {
    color: ${colors.grey};
  }
`;

export default CompanyJobHeaderStyled;
