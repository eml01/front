import { useAppState } from '@/hooks/use-app-state';
import { hasPayrollTab } from '@/pages/app/payroll/levels';
import colors from '@/styles/colors';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

/**
 * Le renvoi vers l'onglet Paie, en tete des deux ecrans qu'il reprend.
 *
 * Les fiches de prestations et leur export existent aux deux endroits : ici, ou les
 * clients les connaissent, et dans l'onglet Paie, ou ils s'inscrivent dans le
 * parcours du mois. Rien n'a bouge sur cette page, et c'est aussi ce que le message
 * dit : quelqu'un qui arrive ici doit comprendre qu'il a le choix, pas croire que son
 * ecran va disparaitre.
 *
 * Rien n'est montre la ou l'onglet n'existe pas : annoncer une nouveaute vers une
 * route qui repondrait 404 est pire que se taire.
 */

interface Props {
  className?: string;
}

const PayrollTabNotice: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartment } = useAppState();

  if (!hasPayrollTab(activeDepartment)) {
    return null;
  }

  return (
    <div className={className}>
      <div className="notice">
        <div className="text">
          <span className="title">{t('payroll.reports-notice.title')}</span>
          <span className="body">{t('payroll.reports-notice.body')}</span>
        </div>
        <Link to="/app/payroll" className="cta">
          {t('payroll.reports-notice.link')}
        </Link>
      </div>
    </div>
  );
};

export default styled(PayrollTabNotice)`
  /*
    L'ecart du haut est un padding, pas une marge. La carte blanche qui porte cet
    ecran (le .container de ContainerView) n'a ni bordure ni padding, donc la marge
    haute du premier enfant traverse les deux conteneurs : elle descendait la carte
    entiere au lieu d'ecarter l'encart de son bord, et l'ecart visible ne bougeait pas.
  */
  padding: 28px 10px 0;

  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
    padding: 14px 18px;
    border-radius: 8px;
    background: ${colors.redLight};
    border: 1px solid ${colors.red};
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .title {
    font-weight: 600;
    font-size: 14px;
    color: ${colors.lightBlack};
  }

  .body {
    font-size: 13px;
    font-weight: 300;
    color: ${colors.lightBlack};
  }

  .cta {
    flex: none;
    padding: 7px 14px;
    border-radius: 6px;
    background: ${colors.red};
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;

    &:hover {
      color: #fff;
      opacity: 0.88;
    }
  }
`;
