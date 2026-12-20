import Icon from '@/components/icon/Icon';
import { humanizeSource } from '@/pages/app/team/recruitment/utils';
import { ApplicationSource } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Chip from './Chip';

type Props = {
  source: ApplicationSource;
  detail?: string | null;
  showIcon?: boolean;
  className?: string;
};

const SourceTag: React.FC<Props> = ({ source, detail, showIcon = true, className }) => {
  const { t } = useTranslation('recruitment');
  const SOURCE_ICON: Record<ApplicationSource, React.ReactNode> = {
    careers_page: <Icon icon={['fas', 'globe']} />,
    qr_code: <Icon icon={['fas', 'qrcode']} />,
    talent_pool: <Icon icon={['fas', 'database']} />,
    manual: <Icon icon={['fas', 'user-plus']} />,
  };
  const SOURCE_KEY: Record<ApplicationSource, string> = {
    careers_page: 'SOURCES.CAREERS_PAGE',
    qr_code: 'SOURCES.QR_CODE',
    talent_pool: 'SOURCES.TALENT_POOL',
    manual: 'SOURCES.MANUAL',
  };
  if (!source) return null;
  const key = SOURCE_KEY[source];
  const label = key ? t(key) : humanizeSource(String(source));
  const icon = SOURCE_ICON[source] ?? <Icon icon={['fas', 'tag']} />;
  return (
    <span className={className}>
      <Chip icon={showIcon ? icon : undefined}>{label}</Chip>
      {detail ? <span className="detail">{detail}</span> : null}
    </span>
  );
};

const SourceTagStyled = styled(SourceTag)`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .detail {
    color: ${colors.grey};
    font-size: 12px;
  }
`;

export default SourceTagStyled;
