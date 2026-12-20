import Error404 from '@/components/Error404';
import { useAppState } from '@/hooks/use-app-state';
import { IHrSheet } from '@/pages/app/reports/hr-sheets';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Redirect, Route, Switch, useLocation, useRouteMatch } from 'react-router-dom';
import PayrollShell from '../components/PayrollShell';
import { usePayrollMonth } from '../usePayrollMonth';
import PeriodSummaryDetail from './PeriodSummaryDetail';
import PeriodSummaryList from './PeriodSummaryList';
moment.tz.setDefault('Atlantic/Reykjavik');

export const PERIOD_SUMMARY_PATH = '/app/payroll/period-summary';
export const periodSummaryDetailUrl = (recordId: string, start: number | string) =>
  `${PERIOD_SUMMARY_PATH}/${recordId}/${start}`;

/**
 * Resume de la periode : c'est l'ecran des fiches de prestations
 * (app/reports/hr-sheets/all), remis dans le parcours de paie et dans le
 * design. Meme source de donnees, memes mutations — seul l'habillage et le
 * jeu de colonnes changent.
 */
const AppPayrollPeriodSummary: React.FC = () => {
  const { activeDepartmentId, users, loadingUsers, inactiveUsers, loadingInactiveUsers } = useAppState();
  /**
   * Le mois vient de l'URL quand on arrive depuis la cloture : sans lui on ouvrirait
   * le mois courant, pas celui qu'on est en train de cloturer.
   */
  const [monthKey, setMonthKey] = usePayrollMonth(() => moment().format('YYYY-MM'));
  const datePickerValue = useMemo(() => moment(monthKey, 'YYYY-MM').startOf('month'), [monthKey]);
  const setDatePickerValue = useCallback((next: Moment) => setMonthKey(next.format('YYYY-MM')), [setMonthKey]);
  const [allHrSheets, setAllHrSheets] = useState<IHrSheet[]>([]);
  const [hrSheets, setHrSheets] = useState<IHrSheet[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const location = useLocation();
  const { path, url } = useRouteMatch();

  useEffect(() => {
    if (!location?.pathname || !location.pathname.endsWith('all')) {
      return;
    }

    if (location?.state) {
      const { pickerDate = null } = location?.state as any;
      if (pickerDate && pickerDate !== datePickerValue.unix()) {
        setDatePickerValue(moment.unix(pickerDate));
        return;
      }
    }

    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();

    if (!mounted || loadingUsers || loadingInactiveUsers) return;

    setLoading(true);
    setAllHrSheets([]);
    setHrSheets([]);
    Axios.get(`${process.env.REACT_APP_API_URL_V4}/timesheets`, {
      params: {
        departmentId: activeDepartmentId,
        month: datePickerValue.format('YYYY-MM'),
      },
      cancelToken: cancelTokenSource.token,
    })
      .then(({ data }) => {
        if (!mounted) return;
        const userIds = [...users, ...inactiveUsers].map((user) => user.recordId);
        const sorted = [...data].sort((a: IHrSheet, b: IHrSheet) => a.lastName.localeCompare(b.lastName));
        setAllHrSheets(sorted);
        // On ne montre que les collaborateurs visibles par ce manager.
        setHrSheets(sorted.filter((sheet: IHrSheet) => userIds.includes(sheet.recordId)));
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.pathname, datePickerValue, loadingUsers, loadingInactiveUsers]);

  return (
    <Switch>
      <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
      <Route path={`${path}/all`}>
        <PayrollShell>
          <PeriodSummaryList
            dataSource={hrSheets}
            allHrSheets={allHrSheets}
            loading={loading}
            datePickerValue={datePickerValue}
            setDatePickerValue={setDatePickerValue}
            setHrSheets={setHrSheets}
          />
        </PayrollShell>
      </Route>
      <Route path={`${path}/:userRecordId/:start`}>
        <PayrollShell flush>
          <PeriodSummaryDetail
            hrSheets={hrSheets}
            datePickerValue={datePickerValue}
            setDatePickerValue={setDatePickerValue}
            setHrSheets={setHrSheets}
          />
        </PayrollShell>
      </Route>
      <Route component={() => <Error404 />} />
    </Switch>
  );
};

export default AppPayrollPeriodSummary;
