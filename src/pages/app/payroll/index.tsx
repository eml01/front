import Error404 from '@/components/Error404';
import { IDepartment } from '@/types/department.model';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import PayrollShell from './components/PayrollShell';
import { transmitsPayroll } from './levels';
import ClosingScreen from './screens/ClosingScreen';
import ExportScreen from './screens/ExportScreen';
import FullReportScreen from './screens/FullReportScreen';
import HoursBalanceScreen from './screens/HoursBalanceScreen';
import LockingScreen from './screens/LockingScreen';
import AppPayrollPeriodSummary from './period-summary';

interface Props {
  department?: IDepartment;
}

/**
 * Section "Paie" : le parcours de fin de mois, de la clôture a la
 * transmission au secretariat social.
 *
 *   Clôture · Verrouillage · Fiches de prestations · Balance d'heures
 *   Rapport complet · Exporter la paie
 *
 * Les fiches de prestations sont branchees sur les vraies donnees
 * (meme source que app/reports/hr-sheets) ; les cinq autres ecrans sont
 * encore alimentes par des mocks (mocks/payroll).
 */
const AppPayrollPage: React.FC<Props> = ({ department }) => {
  const { path, url } = useRouteMatch();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { access } = department || {};
  const transmits = transmitsPayroll(department);

  return (
    <React.Fragment>
      <Helmet>
        <title>{t('MENU.PAYROLL.TITLE')} - Shyfter</title>
      </Helmet>
      <Switch>
        {/*
          Ou l'on atterrit en ouvrant la section, selon ce qu'on y fait.

          Un preparateur vient verifier que le mois tient debout : la cloture est sa
          liste de ce qui cloche. Qui transmet arrive sur les fiches de prestations,
          la matiere meme de ce qu'il va envoyer.

          Sans l'acces aux fiches, cette route n'existe pas et la redirection
          tomberait sur un 404 : la cloture pour tout le monde.
        */}
        <Route
          exact
          path={`${path}`}
          render={() => <Redirect to={`${url}/${transmits && access?.timesheets ? 'period-summary' : 'closing'}`} />}
        />

        <Route path={`${path}/closing`}>
          <PayrollShell>
            <ClosingScreen />
          </PayrollShell>
        </Route>
        {transmits && (
          <Route path={`${path}/locking`}>
            <PayrollShell>
              <LockingScreen />
            </PayrollShell>
          </Route>
        )}
        {/* Le resume porte son propre chrome : la fiche de detail gere son padding. */}
        {access?.timesheets && (
          <Route path={`${path}/period-summary`}>
            <AppPayrollPeriodSummary />
          </Route>
        )}
        <Route path={`${path}/hours-balance`}>
          <PayrollShell>
            <HoursBalanceScreen />
          </PayrollShell>
        </Route>
        {/*
          Verrouillage, rapport complet et export sont les ecrans de qui repond de la
          paie qui part. Sans la route, l'URL tombe sur le 404 : la monter quand meme
          afficherait une page qui se remplit de 403.
        */}
        {transmits && (
          <Route path={`${path}/full-report`}>
            <PayrollShell>
              <FullReportScreen />
            </PayrollShell>
          </Route>
        )}
        {transmits && (
          <Route path={`${path}/export`}>
            <PayrollShell>
              <ExportScreen />
            </PayrollShell>
          </Route>
        )}

        <Route component={() => <Error404 />} />
      </Switch>
    </React.Fragment>
  );
};

export default AppPayrollPage;
