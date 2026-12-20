import { JobStatus } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import { Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const JobStatusTag: React.FC<{ status: JobStatus }> = ({ status }) => {
  const { t } = useTranslation('recruitment');
  const JOB_STATUS_COLOR: Record<JobStatus, string> = {
    published: colors.green,
    draft: colors.grey,
    closed: colors.orange,
    archived: colors.greyLight,
  };
  return <StatusTag color={JOB_STATUS_COLOR[status]}>{t(`JOB_STATUS.${status.toUpperCase()}`)}</StatusTag>;
};

const StatusTag = styled(Tag)`
  border-radius: 4px;
  border: none;
`;

export default JobStatusTag;
