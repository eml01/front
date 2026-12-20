import { useAppState } from '@/hooks/use-app-state';
import { IDepartment } from '@/types/department.model';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { monthFromSearch, withPayrollMonth } from '../usePayrollMonth';
import PayrollVideo from './PayrollVideo';
import { isApproverScreen, transmitsPayroll } from '../levels';
import { payrollTokens } from '../styles/tokens';

/**
 * Sous-nav "Preparation", dans l'ordre du mois : on lit les fiches, on transmet,
 * on verifie, puis on gele et on cloture. Le menu du bandeau lit la meme liste,
 * pour que les deux ne divergent jamais.
 */
export const PAYROLL_TABS = [
  { path: '/app/payroll/closing', labelKey: 'payroll.tabs.closing' },
  { path: '/app/payroll/locking', labelKey: 'payroll.tabs.locking' },
  { path: '/app/payroll/period-summary', labelKey: 'payroll.tabs.period-summary' },
  { path: '/app/payroll/export', labelKey: 'payroll.tabs.export' },
  { path: '/app/payroll/full-report', labelKey: 'payroll.tabs.full-report' },
  { path: '/app/payroll/hours-balance', labelKey: 'payroll.tabs.hours-balance' },
];

/**
 * Les onglets d'un etablissement donne, pour la personne qui le lit.
 *
 * Tant que le compte n'applique pas ses verrous, l'ecran de verrouillage ne peut
 * rien empecher : le proposer laisserait croire a une protection inexistante.
 * Un preparateur n'a ni celui-la ni les deux autres ecrans reserves : ses
 * endpoints repondent 403, et un onglet qui ouvre une page vide se lit comme une
 * panne.
 */
export const payrollTabsFor = (department?: IDepartment) => {
  const tabs = transmitsPayroll(department) ? PAYROLL_TABS : PAYROLL_TABS.filter((tab) => !isApproverScreen(tab.path));

  return department?.params?.payrollLockEnforced ? tabs : tabs.filter((tab) => tab.path !== '/app/payroll/locking');
};

interface Props {
  className?: string;
  children?: React.ReactNode;
  /** L'ecran gere son propre padding (la fiche de prestations, par exemple). */
  flush?: boolean;
}

/**
 * Chrome de la section Paie : porte les tokens du design system, la sous-nav
 * et la zone de contenu (fond gris, cartes blanches).
 */
const PayrollShell: React.FC<Props> = ({ className, children, flush }) => {
  const { activeDepartment } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: false });
  // Le mois affiche suit l'onglet : passer de la cloture aux fiches garde juillet.
  const month = monthFromSearch(useLocation().search);

  return (
    <div className={className}>
      {/* La vidéo de l'écran, la première fois qu'on y arrive : ici parce que le shell
          est le seul point par lequel passent les six écrans. */}
      <PayrollVideo />
      <nav className="subnav">
        <span className="subnav-title">{t('payroll.tabs.preparation')}</span>
        {payrollTabsFor(activeDepartment).map((tab) => (
          <NavLink
            key={tab.path}
            to={withPayrollMonth(tab.path, month)}
            className="subnav-link"
            activeClassName="is-active"
          >
            {t(tab.labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className={`payroll-content${flush ? ' is-flush' : ''}`}>{children}</div>
    </div>
  );
};

export default styled(PayrollShell)`
  ${payrollTokens};
  background: #f4f6fa;
  min-height: calc(100vh - 50px - var(--v4-banner, 0px));

  .subnav {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 24px;
    background: #fff;
    border-bottom: 1px solid var(--border-1);
    overflow-x: auto;
  }

  .subnav-title {
    padding: 14px 4px;
    margin-right: 20px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--shy-grey-300);
    white-space: nowrap;
  }

  .subnav-link {
    padding: 14px 14px 12px;
    border-bottom: 2px solid transparent;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-2);
    white-space: nowrap;

    &:hover {
      color: var(--fg-1);
    }

    &.is-active {
      border-bottom-color: var(--accent);
      font-weight: 600;
      color: var(--fg-1);
    }
  }

  .payroll-content {
    padding: 28px 32px 36px;
    display: flex;
    flex-direction: column;
    gap: 20px;

    &.is-flush {
      padding: 0;
      gap: 0;
    }
  }

  button {
    font-family: inherit;
  }
`;
