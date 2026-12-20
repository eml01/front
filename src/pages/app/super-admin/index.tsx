import Error404 from '@/components/Error404';
import AuthContext from '@/context';
import {
  SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS,
  SUPER_ADMIN_ACCOUNTING_SALES_EMAILS,
  SUPER_ADMIN_ACCOUNT_OPTIONS_ALLOWED_EMAILS,
  SUPER_ADMIN_AI_ALLOWED_EMAILS,
  SUPER_ADMIN_DELETED_PROFILES_EMAILS,
} from '@/utils';
import React, { useContext, useState } from 'react';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import ModalGossip from '../menus/ModalGossip';
import AppSuperAdminAccountManagementPage from './account-management';
import SuperAdminAccountingAccountOptions from './accounting/account-options';
import SuperAdminAccountingCreditNotes from './accounting/credit-notes';
import SuperAdminAccountingCreditNote from './accounting/credit-notes/credit-note';
import SuperAdminAccountingCustomers from './accounting/customers';
import SuperAdminAccountingCustomer from './accounting/customers/customer';
import SuperAdminAccountingInvoices from './accounting/invoices';
import SuperAdminAccountingInvoice from './accounting/invoices/invoice';
import SuperAdminAccountingNewInvoice from './accounting/invoices/new';
import SuperAdminAccountingOffers from './accounting/offers';
import SuperAdminAccountingPartnerInvoices from './accounting/partner-invoices';
import SuperAdminAccountingPartnerInvoice from './accounting/partner-invoices/partner-invoice';
import AppSuperAdminPricingBatchPage from './accounting/pricing-batch';
import AppSuperAdminPricingMigrationPage from './accounting/pricing-migration';
import AppSuperAdminPricingSimulatorPage from './accounting/pricing-simulator';
import SuperAdminAccountingQuotes from './accounting/quotes';
import SuperAdminAccountingNewQuote from './accounting/quotes/new';
import SuperAdminAccountingSubscriptions from './accounting/subscriptions';
import SuperAdminAccountingSubscription from './accounting/subscriptions/subscription';
import AppSuperAdminAccountsPage from './accounts';
import AppSuperAdminUsersBatchUsers from './batch-users';
import AppSuperAdminChangeEmailPage from './change-email';
import AppSuperAdminDataMetrics from './data-metrics';
import AppSuperAdminDeletedProfiles from './deleted-profiles';
import AppSuperAdminHubSpotSync from './hubspot-sync';
import SuperAdminIac from './iac';
import AppSuperAdminImpersonate from './impersonate';
import AppSuperAdminUsersImportPage from './import-users';
import AppSuperAdminNpsPage from './nps';
import AppSuperAdminAiKnowledgePage from './ai-knowledge';
import AppSuperAdminAiCostBreakdownPage from './ai-cost-breakdown';
import AppSuperAdminAiFailuresPage from './ai-failures';
import AppSuperAdminAiOverviewPage from './ai-overview';
import AppSuperAdminAiUsagePage from './ai-usage';

interface Props {
  role?: string;
  level?: string;
}

const AppSuperAdminPage: React.FC<Props> = ({ role, level }) => {
  const { path, url } = useRouteMatch();
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const [modalGossipVisible, setModalGossipVisible] = useState<boolean>(true);

  return (
    <Switch>
      <Route exact path={`${path}`} render={() => <Redirect to={`${url}/accounts`} />} />
      <Route path={`${path}/accounts`}>
        <AppSuperAdminAccountsPage role={role} />
      </Route>
      {role === 'SUPER-ADMIN' && (
        <Route path={`${path}/change-email`}>
          <AppSuperAdminChangeEmailPage />
        </Route>
      )}
      <Route path={`${path}/users-import`}>
        <AppSuperAdminUsersImportPage />
      </Route>
      <Route path={`${path}/account-management`}>
        <AppSuperAdminAccountManagementPage />
      </Route>
      {role === 'SUPER-ADMIN' && (
        <Route path={`${path}/nps`}>
          <AppSuperAdminNpsPage />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && userDetails && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails.email) && (
        <Route path={`${path}/ai-knowledge`}>
          <AppSuperAdminAiKnowledgePage />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && userDetails && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails.email) && (
        <Route path={`${path}/ai-cost-breakdown`}>
          <AppSuperAdminAiCostBreakdownPage />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && userDetails && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails.email) && (
        <Route path={`${path}/ai-usage`}>
          <AppSuperAdminAiUsagePage />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && userDetails && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails.email) && (
        <Route path={`${path}/ai-overview`}>
          <AppSuperAdminAiOverviewPage />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && userDetails && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails.email) && (
        <Route path={`${path}/ai-failures`}>
          <AppSuperAdminAiFailuresPage />
        </Route>
      )}
      <Route path={`${path}/users-batch`}>
        <AppSuperAdminUsersBatchUsers />
      </Route>
      {role === 'SUPER-ADMIN' && (
        <Route path={`${path}/impersonate`}>
          <AppSuperAdminImpersonate />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && level === '1001' && (
        <Route path={`${path}/data-metrics`}>
          <AppSuperAdminDataMetrics />
        </Route>
      )}
      {role === 'SUPER-ADMIN' && (
        <Route path={`${path}/hubspot-sync`}>
          <AppSuperAdminHubSpotSync />
        </Route>
      )}
      {role === 'SUPER-ADMIN' &&
        userDetails &&
        SUPER_ADMIN_DELETED_PROFILES_EMAILS.includes(userDetails.email) &&
        !impersonate && (
          <Route path={`${path}/deleted-profiles`}>
            <AppSuperAdminDeletedProfiles />
          </Route>
        )}
      {role === 'SUPER-ADMIN' && (level === '1000' || level === '1001') && (
        <Route path={`${path}/accounting/quotes/new`}>
          <SuperAdminAccountingNewQuote />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS && (
        <Route path={`${path}/accounting/quotes/:quoteId`}>
          <SuperAdminAccountingNewQuote />
        </Route>
      )}
      <Route path={`${path}/accounting/quotes`}>
        <SuperAdminAccountingQuotes />
      </Route>
      <Route path={`${path}/accounting/offers`}>
        <SuperAdminAccountingOffers />
      </Route>
      {SUPER_ADMIN_ACCOUNT_OPTIONS_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/account-options`} exact>
          <SuperAdminAccountingAccountOptions />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/customers`} exact>
          <SuperAdminAccountingCustomers />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/customers/:customerId`}>
          <SuperAdminAccountingCustomer />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/invoices`} exact>
          <SuperAdminAccountingInvoices />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/invoices/new`}>
          <SuperAdminAccountingNewInvoice />
        </Route>
      )}
      <Route path={`${path}/iac/:filterId`}>
        <SuperAdminIac />
      </Route>
      <Route path={`${path}/iac`}>
        <SuperAdminIac />
      </Route>
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/invoices/:invoiceId`} exact>
          <SuperAdminAccountingInvoice />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/credit-notes`} exact>
          <SuperAdminAccountingCreditNotes />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/credit-notes/:creditNoteId`} exact>
          <SuperAdminAccountingCreditNote />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/subscriptions`} exact>
          <SuperAdminAccountingSubscriptions />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/subscriptions/:subscriptionId`}>
          <SuperAdminAccountingSubscription />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/partner-invoices`} exact>
          <SuperAdminAccountingPartnerInvoices />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/partner-invoices/:invoiceId`} exact>
          <SuperAdminAccountingPartnerInvoice />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_SALES_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/pricing-batch`} exact>
          <AppSuperAdminPricingBatchPage />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_SALES_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/pricing-migration`} exact>
          <AppSuperAdminPricingMigrationPage />
        </Route>
      )}
      {SUPER_ADMIN_ACCOUNTING_SALES_EMAILS.includes(userDetails!.email) && (
        <Route path={`${path}/accounting/pricing-simulator`} exact>
          <AppSuperAdminPricingSimulatorPage />
        </Route>
      )}
      <Route path={`${path}/gossip`}>
        <ModalGossip visible={modalGossipVisible} setVisible={setModalGossipVisible} />
      </Route>
      <Route component={() => <Error404 />} />
    </Switch>
  );
};

export default AppSuperAdminPage;
