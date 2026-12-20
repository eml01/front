import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  applicantName: string;
  recruiter?: { name: string; initials: string } | null;
  onSeeOtherJobs?: () => void;
  className?: string;
};

const ApplySuccess: React.FC<Props> = ({ applicantName, recruiter, onSeeOtherJobs, className }) => {
  const { t } = useTranslation('recruitment');
  return (
    <div className={className}>
      <span className="success-badge">
        <Icon icon={['fas', 'check']} className="success-check" />
      </span>
      <h3 className="success-title">{t('PUBLIC.SUCCESS_TITLE')}</h3>
      <p className="success-text">{t('PUBLIC.SUCCESS_MESSAGE', { name: applicantName })}</p>

      {recruiter && (
        <div className="recruiter-card">
          <span className="recruiter-avatar">{recruiter.initials}</span>
          <div className="recruiter-text">
            <div className="recruiter-name">{recruiter.name}</div>
            <div className="recruiter-role">{t('PUBLIC.SUCCESS_RECRUITER_ROLE')}</div>
          </div>
        </div>
      )}

      {onSeeOtherJobs && (
        <span
          className="other-jobs"
          role="button"
          tabIndex={0}
          onClick={onSeeOtherJobs}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onSeeOtherJobs();
          }}
        >
          {t('PUBLIC.SEE_OTHER_JOBS')}
        </span>
      )}
    </div>
  );
};

const ApplySuccessStyled = styled(ApplySuccess)`
  text-align: center;
  padding: clamp(24px, 6vw, 40px) 0;

  .success-badge {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--brand-soft, ${colors.greenExtraLight});
    color: var(--brand, ${colors.green});
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .success-check {
    font-size: 26px;
  }

  .success-title {
    font-weight: 800;
    font-size: clamp(20px, 4vw, 24px);
    margin: 18px 0 0;
  }

  .success-text {
    color: ${colors.grey};
    max-width: 44ch;
    margin: 10px auto 0;
    line-height: 1.6;
  }

  .recruiter-card {
    border: 1px solid ${colors.greyLight};
    border-radius: 14px;
    padding: 16px 18px;
    margin: 24px auto 0;
    max-width: 380px;
    display: flex;
    align-items: center;
    gap: 14px;
    text-align: left;
  }

  .recruiter-avatar {
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 50%;
    background: var(--brand-soft, ${colors.greenExtraLight});
    color: var(--brand, ${colors.green});
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .recruiter-name {
    font-weight: 700;
    font-size: 14px;
  }

  .recruiter-role {
    color: ${colors.grey};
    font-size: 13px;
    margin-top: 2px;
  }

  .other-jobs {
    display: inline-block;
    margin-top: 22px;
    font-weight: 700;
    font-size: 14px;
    color: var(--brand, ${colors.green});
    cursor: pointer;
  }
`;

export default ApplySuccessStyled;
