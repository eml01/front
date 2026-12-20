import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';

type Props = {
  className?: string;
  href: string;
};

const ButtonFormLink: React.FC<Props> = ({ className, href }) => {
  const { t } = useTranslation();

  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      <Icon icon={['fas', 'link']} />
      <span>{t('GLOBAL.LINK')}</span>
    </a>
  );
};

export default styled(ButtonFormLink)`
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 11px;
  background-color: #f6ffed;
  color: ${colors.green};
  font-size: 12px;
  font-weight: 600;

  &:hover,
  &:focus {
    background-color: ${colors.greenLight};
    color: ${colors.green};
  }

  svg {
    margin-right: 5px;
    font-size: 11px;
  }
`;
