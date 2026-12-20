import { useAppState } from '@/hooks/use-app-state';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import PayrollLevelSettings from './PayrollLevelSettings';
import PayrollLockSettings from './PayrollLockSettings';

/**
 * Les reglages de la paie, ensemble, dans leur propre onglet.
 *
 * Ils vivaient au bas des parametres RH, entre des reglages qui n'ont rien a voir.
 * Reserves a qui repond de la paie de l'etablissement, ils y disparaissaient par
 * blocs selon la venue ouverte, au milieu d'une page qui, elle, restait la : on
 * cherchait un interrupteur qui n'etait plus nulle part. Un onglet entier absent
 * se comprend, un trou dans une page non.
 *
 * Les deux blocs portent leur propre garde et leurs propres endpoints V4 : cet
 * onglet ne fait que les reunir sous un titre.
 */
interface Props {
  className?: string;
}

const HrPayroll: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartment } = useAppState();

  return (
    <div className={className}>
      <h2>{t('MENU.PAYROLL.TITLE')}</h2>
      <p className="intro">
        {t('SETTINGS.HR.PAYROLL_TAB.INTRO', {
          company: activeDepartment?.company ?? t('SETTINGS.HR.PAYROLL_TAB.THIS_ESTABLISHMENT'),
        })}
      </p>
      <PayrollLockSettings />
      <PayrollLevelSettings />
    </div>
  );
};

export default styled(HrPayroll)`
  .intro {
    font-size: 13px;
    font-weight: 300;
    color: #51657a;
    max-width: 780px;
    margin-bottom: 4px;
  }
`;
