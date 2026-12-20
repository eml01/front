import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const Header: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <header className={className}>
      <div className="left">
        <h2>{t('AI_REPORTS.TITLE')}</h2>
      </div>
    </header>
  );
};

export default styled(Header)`
  display: flex;
  align-items: center;
  justify-content: space-between;

  /* && pour passer devant la règle margin-left de TableView et aligner le titre sur la box. */
  && > .left > h2 {
    color: ${colors.blue};
    margin: 0 0 0 20px;
  }
`;
