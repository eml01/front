import Error404 from '@/components/Error404';
import React, { useMemo, useState } from 'react';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import AppSuperAdminAccountPage from './account';
import { ACCOUNTS_QUERYSTRING_KEY, AccountsSortBy, GetAccountsParams } from './api';
import AccountsList from './components/AccountsList';
import ModalInvoiceCheck from './components/ModalInvoiceCheck';
import { useAccountsList } from './hooks/use-accounts-list';

interface Props {
  role?: string;
}

const buildInitialParams = (): GetAccountsParams => {
  const raw = window.location.search || '';
  const saved = localStorage.getItem(ACCOUNTS_QUERYSTRING_KEY);
  // Distinguish "first visit ever" from "user explicitly cleared filters" :
  //   - first visit → no URL params, no saved key → apply default accountTypes
  //   - returning user → URL or localStorage exists (even with no accountTypes[]) → keep empty
  const hasUrl = raw.length > 1;
  const hasSaved = saved !== null;
  const isFirstVisit = !hasUrl && !hasSaved;
  const sp = new URLSearchParams(hasUrl ? raw : saved || '');
  const accountTypes = sp.getAll('accountTypes[]');
  const salesPartnerIds = sp.getAll('salesPartnerIds[]');
  const customerSuccessIds = sp.getAll('customerSuccessIds[]');
  return {
    q: sp.get('q') || undefined,
    accountTypes: accountTypes.length > 0 ? accountTypes : isFirstVisit ? ['PAID', 'LEAD'] : undefined,
    accountManagerId: sp.get('accountManagerId') || undefined,
    customerSuccessIds: customerSuccessIds.length > 0 ? customerSuccessIds : undefined,
    hrPartnerId: sp.get('hrPartnerId') || undefined,
    salesPartnerIds: salesPartnerIds.length > 0 ? salesPartnerIds : undefined,
    sort_by: (sp.get('sort_by') as AccountsSortBy) || undefined,
    sort_direction: (sp.get('sort_direction') as 'asc' | 'desc') || undefined,
    page: sp.get('page') ? parseInt(sp.get('page') as string, 10) : 1,
    per_page: sp.get('per_page') ? parseInt(sp.get('per_page') as string, 10) : 10,
  };
};

const AppSuperAdminAccountsPage: React.FC<Props> = ({ role }) => {
  const { path, url } = useRouteMatch();
  const initialParams = useMemo<GetAccountsParams>(() => buildInitialParams(), []);
  const [params, setParams] = useState<GetAccountsParams>(initialParams);
  const [showModalInvoiceCheck, setShowModalInvoiceCheck] = useState<boolean>(false);

  const isListRoute = location?.pathname === '/app/super-admin/accounts/all';
  const { loading, accounts, meta } = useAccountsList(params, isListRoute);

  const handleParamsChange = (partial: Partial<GetAccountsParams>) => {
    setParams((prev) => ({ ...prev, ...partial, page: 1 }));
  };

  const handleTableChange = (
    page: number,
    perPage: number,
    sort_by: GetAccountsParams['sort_by'],
    sort_direction: GetAccountsParams['sort_direction'],
  ) => {
    setParams((prev) => ({
      ...prev,
      page,
      per_page: perPage,
      sort_by,
      sort_direction,
    }));
  };

  return (
    <Switch>
      <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
      <Route path={`${path}/all`}>
        <AccountsList
          params={params}
          accounts={accounts}
          meta={meta}
          loadingAccounts={loading}
          onParamsChange={handleParamsChange}
          onTableChange={handleTableChange}
          setShowModalInvoiceCheck={setShowModalInvoiceCheck}
        />
        <ModalInvoiceCheck visible={showModalInvoiceCheck} setShowModalInvoiceCheck={setShowModalInvoiceCheck} />
      </Route>
      <Route path={`${path}/:accountId/:departmentId`}>
        <AppSuperAdminAccountPage role={role} />
      </Route>
      <Route component={() => <Error404 />} />
    </Switch>
  );
};

export default AppSuperAdminAccountsPage;
