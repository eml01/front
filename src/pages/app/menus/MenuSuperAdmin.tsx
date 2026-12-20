import AuthContext from '@/context';
import ModalSwitchToNewPricing from '@/pages/app/super-admin/accounting/pricing-migration/ModalSwitchToNewPricing';
import {
  SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS,
  SUPER_ADMIN_ACCOUNTING_SALES_EMAILS,
  SUPER_ADMIN_ACCOUNT_OPTIONS_ALLOWED_EMAILS,
  SUPER_ADMIN_AI_ALLOWED_EMAILS,
  SUPER_ADMIN_DELETED_PROFILES_EMAILS,
} from '@/utils';
import { Menu } from 'antd';
import SubMenu from 'antd/lib/menu/SubMenu';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import Tag from '../components/Tag';
import ModalGossip from './ModalGossip';

interface Props {
  role?: string;
  level?: string;
}

const MenuSuperAdmin: React.FC<Props> = ({ role, level, ...props }) => {
  const { t } = useTranslation();
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const [modalGossipVisible, setModalGossipVisible] = useState<boolean>(false);
  const [simulatorModalVisible, setSimulatorModalVisible] = useState<boolean>(false);

  const onCreateGossip = () => {
    setModalGossipVisible(true);
  };

  return (
    <Menu style={{ maxHeight: 'calc(100vh - 80px - var(--v4-banner, 0px))', overflowY: 'auto' }} {...props}>
      <Menu.Item key="accounts">
        <NavLink activeClassName="is-active" to="/app/super-admin/accounts/all" className="menu_super_admin_accounts">
          Liste des comptes
        </NavLink>
      </Menu.Item>
      {SUPER_ADMIN_ACCOUNTING_SALES_EMAILS.includes(userDetails!.email) && (
        <SubMenu title="Pricing Switch" key="pricing-switch-submenu">
          <Menu.Item key="pricing-migration">
            <NavLink
              activeClassName="is-active"
              to="/app/super-admin/accounting/pricing-migration"
              className="menu_super_admin_accounting_pricing_migration"
              exact
            >
              Pricing migration
            </NavLink>
          </Menu.Item>
          <Menu.Item key="pricing-batch">
            <NavLink
              activeClassName="is-active"
              to="/app/super-admin/accounting/pricing-batch"
              className="menu_super_admin_accounting_pricing_batch"
              exact
            >
              Pricing Batch
            </NavLink>
          </Menu.Item>
        </SubMenu>
      )}
      <Menu.Item key="pricing-simulator" onClick={() => setSimulatorModalVisible(true)}>
        Pricing simulator
      </Menu.Item>
      <Menu.Item key="change-email">
        {role === 'SUPER-ADMIN' && (
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/change-email"
            className="menu_super_admin_change-email"
          >
            Modification adresses e-mail
          </NavLink>
        )}
      </Menu.Item>
      <Menu.Item key="users-import">
        <NavLink
          activeClassName="is-active"
          to="/app/super-admin/users-import"
          className="menu_super_admin_users-import"
        >
          {`Users import`}
        </NavLink>
      </Menu.Item>
      <Menu.Item key="profiles-import">
        <NavLink
          activeClassName="is-active"
          to="/app/super-admin/account-management"
          className="menu_super_admin_account-management"
        >
          {`Account management`}
          <Tag name="BETA" background="#fc5c7d" color="#fff" style={{ marginLeft: 15 }} />
        </NavLink>
      </Menu.Item>
      <Menu.Item key="users-batch">
        <NavLink activeClassName="is-active" to="/app/super-admin/users-batch" className="menu_super_admin_users-batch">
          {`Modification d'utilisateurs`}
        </NavLink>
      </Menu.Item>
      <Menu.Item key="impersonate">
        {role === 'SUPER-ADMIN' && (
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/impersonate"
            className="menu_super_admin_impersonate"
          >
            {`Impersonate`}
          </NavLink>
        )}
      </Menu.Item>
      {role === 'SUPER-ADMIN' &&
        userDetails?.email &&
        SUPER_ADMIN_DELETED_PROFILES_EMAILS.includes(userDetails.email) &&
        !impersonate && (
          <Menu.Item key="deleted-profiles">
            <NavLink
              activeClassName="is-active"
              to="/app/super-admin/deleted-profiles"
              className="menu_super_admin_deleted-profiles"
            >
              Deleted profiles
            </NavLink>
          </Menu.Item>
        )}
      {!SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Menu.Item key="offers">
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/accounting/offers"
            className="menu_super_admin_accounting_offers"
            exact
          >
            Offers
          </NavLink>
        </Menu.Item>
      )}
      {!SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <Menu.Item key="quotes">
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/accounting/quotes"
            className="menu_super_admin_accounting_quotes"
            exact
          >
            Quotes
          </NavLink>
        </Menu.Item>
      )}
      {role === 'SUPER-ADMIN' && (
        <Menu.Item key="nps">
          <NavLink activeClassName="is-active" to="/app/super-admin/nps" className="menu_super_admin_nps">
            NPS
          </NavLink>
        </Menu.Item>
      )}
      {role === 'SUPER-ADMIN' && SUPER_ADMIN_AI_ALLOWED_EMAILS.includes(userDetails!.email) && (
        <SubMenu title="IA" key="ia-submenu">
          <>
            <Menu.Item key="ai-overview">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/ai-overview"
                className="menu_super_admin_ai-overview"
              >
                Overview
              </NavLink>
            </Menu.Item>
            <Menu.Item key="ai-knowledge">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/ai-knowledge"
                className="menu_super_admin_ai-knowledge"
              >
                IA Quadrant
              </NavLink>
            </Menu.Item>
            <Menu.Item key="ai-cost-breakdown">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/ai-cost-breakdown"
                className="menu_super_admin_ai-cost-breakdown"
              >
                Cost Breakdown
              </NavLink>
            </Menu.Item>
            <Menu.Item key="ai-usage">
              <NavLink activeClassName="is-active" to="/app/super-admin/ai-usage" className="menu_super_admin_ai-usage">
                Usage
              </NavLink>
            </Menu.Item>
            <Menu.Item key="ai-failures">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/ai-failures"
                className="menu_super_admin_ai-failures"
              >
                Échecs
              </NavLink>
            </Menu.Item>
          </>
        </SubMenu>
      )}
      {role === 'SUPER-ADMIN' && level === '1001' && (
        <Menu.Item key="data-metrics">
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/data-metrics"
            className="menu_super_admin_data_metrics"
          >
            {t('SUPER_ADMIN.TITLES.DATA_METRICS')}
          </NavLink>
        </Menu.Item>
      )}
      {role === 'SUPER-ADMIN' && (
        <Menu.Item key="hubspot-sync">
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/hubspot-sync"
            className="menu_super_admin_hubspot_sync"
          >
            Synchro HubSpot
          </NavLink>
        </Menu.Item>
      )}
      {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && !impersonate && (
        <SubMenu title="Accounting" key="accounting-submenu">
          <>
            <Menu.Item key="customers">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/customers"
                className="menu_super_admin_accounting_customers"
                exact
              >
                Customers
              </NavLink>
            </Menu.Item>
            <Menu.Item key="invoices">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/invoices"
                className="menu_super_admin_accounting_invoices"
                exact
              >
                Invoices
              </NavLink>
            </Menu.Item>
            <Menu.Item key="subscriptions">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/subscriptions"
                className="menu_super_admin_accounting_subscriptions"
                exact
              >
                Subscriptions
              </NavLink>
            </Menu.Item>
            <Menu.Item key="pricing-migration">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/pricing-migration"
                className="menu_super_admin_accounting_pricing_migration"
                exact
              >
                Pricing migration
              </NavLink>
            </Menu.Item>
            <Menu.Item key="credit-notes">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/credit-notes"
                className="menu_super_admin_accounting_credit-notes"
                exact
              >
                Credit notes
              </NavLink>
            </Menu.Item>
            <Menu.Item key="quotes">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/quotes"
                className="menu_super_admin_accounting_quotes"
                exact
              >
                Quotes
              </NavLink>
            </Menu.Item>
            <Menu.Item key="offers">
              <NavLink
                activeClassName="is-active"
                to="/app/super-admin/accounting/offers"
                className="menu_super_admin_accounting_offers"
                exact
              >
                Offers
              </NavLink>
            </Menu.Item>
          </>
        </SubMenu>
      )}
      {SUPER_ADMIN_ACCOUNT_OPTIONS_ALLOWED_EMAILS.includes(userDetails!.email) && !impersonate && (
        <Menu.Item key="account-options">
          <NavLink
            activeClassName="is-active"
            to="/app/super-admin/accounting/account-options"
            className="menu_super_admin_accounting_account_options"
            exact
          >
            Account options
          </NavLink>
        </Menu.Item>
      )}
      <Menu.Item key="gossip" onClick={onCreateGossip}>
        Create gossip
      </Menu.Item>
      <ModalGossip visible={modalGossipVisible} setVisible={setModalGossipVisible} />
      <ModalSwitchToNewPricing
        visible={simulatorModalVisible}
        onClose={() => setSimulatorModalVisible(false)}
        onSuccess={() => setSimulatorModalVisible(false)}
        accountId="new"
        accountName="Simulation"
        setupMode
        simulatorMode
      />
    </Menu>
  );
};

export default MenuSuperAdmin;
