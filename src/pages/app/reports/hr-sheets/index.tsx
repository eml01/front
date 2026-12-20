import Error404 from '@/components/Error404';
import { useAppState } from '@/hooks/use-app-state';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { Redirect, Route, Switch, useLocation, useRouteMatch } from 'react-router-dom';
import HrSheetPage from './components/HrSheetPage';
import HrSheetsList from './components/HrSheetsList';
moment.tz.setDefault('Atlantic/Reykjavik');

export interface IHrSheet {
  recordId: string;
  displayName: string;
  firstName: string;
  lastName: string;
  status?: {
    id: string;
    name: string;
  };
  start: number;
  end: number;
  hours: number;
  dayoffs: number;
  unplanned: number;
  validated: boolean;
  /** Quand la fiche a ete validee (heure murale) et par qui. Absent des validations
   *  d'avant juillet 2026, qui n'enregistraient pas leur auteur. */
  validatedAt?: string | null;
  validatedBy?: string | null;
  ssa: boolean | null;
  ssaId: string;
  clocking: number;
  viewmode: 'PLANNED' | 'CLOCKIN';
}

const AppReportsHrSheets: React.FC = () => {
  const { activeDepartmentId, users, loadingUsers, inactiveUsers, loadingInactiveUsers } = useAppState();
  const [datePickerValue, setDatePickerValue] = useState<Moment>(moment().startOf('month'));
  const [allHrSheets, setAllHrSheets] = useState<IHrSheet[]>([]);
  const [hrSheets, setHrSheets] = useState<IHrSheet[]>([]);
  const [loadingHrSheets, setLoadingHrSheets] = useState<boolean>(false);
  const location = useLocation();

  useEffect(() => {
    if (!location?.pathname || !location?.pathname.endsWith('all')) {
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

    setLoadingHrSheets(true);
    setAllHrSheets([]);
    setHrSheets([]);
    Axios.get(`${process.env.REACT_APP_API_URL_V4}/timesheets`, {
      params: {
        departmentId: activeDepartmentId,
        month: datePickerValue.format('YYYY-MM'),
      },
    })
      .then(({ data }) => {
        const userIds = [...users, ...inactiveUsers].map((user) => user.recordId);
        setAllHrSheets(data.sort((a: IHrSheet, b: IHrSheet) => a.lastName.localeCompare(b.lastName)));
        setHrSheets(
          data
            .filter((sheet: IHrSheet) => userIds.includes(sheet.recordId)) // Filter by userIds
            .sort((a: IHrSheet, b: IHrSheet) => a.lastName.localeCompare(b.lastName)), // Sort alphabetically by firstName
        );
      })
      .catch((error) => {})
      .finally(() => {
        setLoadingHrSheets(false);
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [location?.pathname, datePickerValue, loadingUsers, loadingInactiveUsers]);

  const { path, url } = useRouteMatch();

  return (
    <Switch>
      <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
      <Route path={`${path}/all`}>
        <HrSheetsList
          departmentId={activeDepartmentId}
          dataSource={hrSheets}
          loading={loadingHrSheets}
          datePickerValue={datePickerValue}
          setDatePickerValue={setDatePickerValue}
          setHrSheets={setHrSheets}
          allHrSheets={allHrSheets}
        />
      </Route>
      <Route path={`${path}/:userRecordId/:start`}>
        <HrSheetPage
          hrSheets={hrSheets}
          datePickerValue={datePickerValue}
          setDatePickerValue={setDatePickerValue}
          setHrSheets={setHrSheets}
        />
      </Route>
      <Route component={() => <Error404 />} />
    </Switch>
  );
};

export default AppReportsHrSheets;
