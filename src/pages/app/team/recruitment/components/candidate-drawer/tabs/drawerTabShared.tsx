import { InterviewStatus, RecommendationType, ReferenceStatus } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import React from 'react';
import styled from 'styled-components';

export const TabPaneStyled = styled.div`
  font-size: 13.5px;
  /* Each tab reads as a white card on the light canvas of the popup. */
  background: #ffffff;
  border: 1px solid #e2e7ee;
  border-radius: 14px;
  padding: 20px 24px;

  .empty-hint {
    color: ${colors.grey};
    font-size: 13.5px;
    padding: 6px 0;
  }

  .icon-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 5px 0;
    font-size: 13.5px;
    line-height: 1.5;

    .anticon {
      color: ${colors.grey};
      font-size: 15px;
      margin-top: 3px;
    }
  }

  .row-label {
    width: 116px;
    flex-shrink: 0;
    color: ${colors.grey};
  }

  .meta {
    color: ${colors.grey};
    font-size: 13.5px;
  }

  .meta-right {
    color: ${colors.grey};
    font-size: 13.5px;
    margin-left: auto;
  }

  .sub-meta {
    color: ${colors.grey};
    font-size: 13.5px;
  }

  .row-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .status-tag {
    border-radius: 4px;
    border: none;
  }

  .flex1 {
    flex: 1;
  }

  .add-button {
    margin-bottom: 14px;
  }

  .margin-top-4 {
    margin-top: 4px;
  }

  .card-block {
    margin-bottom: 14px;
  }

  .grey-line {
    color: ${colors.grey};
  }
`;

export const LANGUAGE_ALIASES: Record<string, 'EN' | 'FR' | 'NL' | 'ES'> = {
  '1': 'FR',
  '2': 'NL',
  '3': 'EN',
  '4': 'ES',
  en: 'EN',
  english: 'EN',
  anglais: 'EN',
  engels: 'EN',
  inglés: 'EN',
  ingles: 'EN',
  fr: 'FR',
  french: 'FR',
  français: 'FR',
  francais: 'FR',
  frans: 'FR',
  francés: 'FR',
  frances: 'FR',
  nl: 'NL',
  dutch: 'NL',
  néerlandais: 'NL',
  neerlandais: 'NL',
  nederlands: 'NL',
  neerlandés: 'NL',
  neerlandes: 'NL',
  es: 'ES',
  spanish: 'ES',
  espagnol: 'ES',
  spaans: 'ES',
  español: 'ES',
  espanol: 'ES',
};

export const InfoLine: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({
  icon,
  label,
  children,
}) => (
  <div className="icon-row">
    {icon}
    <span className="row-label">{label}</span>
    <div className="flex1">{children}</div>
  </div>
);

export const RECOMMENDATION_COLOR: Record<RecommendationType, string> = {
  strong_yes: colors.green,
  yes: colors.green,
  maybe: colors.orange,
  no: colors.red,
};

export const INTERVIEW_STATUS_COLOR: Record<InterviewStatus, string> = {
  proposed: colors.orange,
  confirmed: colors.green,
  scheduled: colors.green,
  completed: colors.grey,
  cancelled: colors.red,
  no_show: colors.red,
  rescheduled: colors.orange,
};

export const REFERENCE_STATUS_COLOR: Record<ReferenceStatus, string> = {
  pending: colors.grey,
  contacted: colors.blue,
  completed: colors.green,
  declined: colors.red,
};
