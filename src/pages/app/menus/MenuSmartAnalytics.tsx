import React, { FC } from 'react';
import styled from 'styled-components';
import { Menu } from 'antd';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

type MenuSmartAnalyticsProps = {
  className?: string;
};

const MenuSmartAnalytics: FC<MenuSmartAnalyticsProps> = ({ className, ...props }) => {
  const { t } = useTranslation();

  // Aligne sur les premiers niveaux du SideMenu de Smart Analytics. Les
  // items de "Chiffre d'affaires" pointent sur leur seul sous-tab pour
  // garder l'experience cliquable d'un seul coup.
  return (
    <Menu className={className} {...props}>
      <Menu.ItemGroup title={t('smart-analytics.title')}>
        <Menu.Item key={'planned-vs-clocking'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/planned-vs-clocking`}>
            {t('smart-analytics.planning-vs-clocking.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'sales-forecast-vs-actual-sales'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/sales-forecast-vs-actual-sales`}>
            {t('smart-analytics.turnover.category-title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'employee-costs'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/employee-costs`}>
            {t('smart-analytics.employee-costs.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'labour-cost-mix'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/labour-cost-mix`}>
            {t('smart-analytics.labour-cost-mix.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'productivity'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/productivity`}>
            {t('smart-analytics.productivity.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'planning-adherence'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/planning-adherence`}>
            {t('smart-analytics.planning-adherence.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'planning-operations'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/planning-operations`}>
            {t('smart-analytics.planning-operations.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'clocking-operations'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/clocking-operations`}>
            {t('smart-analytics.clocking-operations.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'clocking-statistics'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/clocking-statistics`}>
            {t('smart-analytics.clocking-statistics.title')}
          </NavLink>
        </Menu.Item>
        <Menu.Item key={'hr'}>
          <NavLink activeClassName="is-active" to={`/app/smart-analytics/hr`}>
            {t('smart-analytics.hr.title')}
          </NavLink>
        </Menu.Item>
      </Menu.ItemGroup>
    </Menu>
  );
};

const MenuSmartAnalyticsStyled = styled(MenuSmartAnalytics)`
  max-height: calc(100vh - 80px - var(--v4-banner, 0px));
  overflow-y: auto;
`;

export default MenuSmartAnalyticsStyled;
