import { IUser } from '@/types/user.model';
import { hiddenTabs } from '@/utils/managedProfileRestrictions';
import { Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  activeTab: string;
  setActiveTab: React.Dispatch<React.SetStateAction<string>>;
  user?: IUser | null;
  /** L'onglet Compteurs n'existe pas pour tout le monde : meme regle qu'en large. */
  countersVisible?: boolean;
}

const TabSelector: React.FC<Props> = ({ className, activeTab, setActiveTab, user, countersVisible }) => {
  const { t } = useTranslation();
  // Tabs the managing agency hides are not offered here either, otherwise the
  // narrow layout would still let one pick a tab that renders nothing.
  const hidden = hiddenTabs(user);
  const tabs = [
    { value: 'DASHBOARD', label: t('DASHBOARD.TITLE') },
    { value: 'PROFILE', label: t('USERS.PROFILE') },
    { value: 'ACTIVITY', label: t('GLOBAL.ACTIVITY') },
    { value: 'COUNTERS', label: t('GLOBAL.COUNTERS') },
    { value: 'REPORTS', label: t('MENU.REPORTS.TITLE') },
    { value: 'DOCUMENTS', label: t('GLOBAL.DOCUMENTS') },
    { value: 'NOTES', label: t('GLOBAL.NOTES') },
  ]
    .filter((tab) => !hidden.includes(tab.value))
    .filter((tab) => tab.value !== 'COUNTERS' || countersVisible !== false);

  const onChange = (value: string) => {
    setActiveTab(value);
  };

  return (
    <div className={className}>
      <span>{t('GLOBAL.TAB')}</span>
      <Select size="large" value={activeTab} onChange={onChange}>
        {tabs.map((tab) => (
          <Select.Option key={tab.value} value={tab.value}>
            {tab.label}
          </Select.Option>
        ))}
      </Select>
    </div>
  );
};

export default styled(TabSelector)`
  display: none;

  @media screen and (max-width: 900px) {
    display: block;
    margin-left: 25px;
    margin-right: 25px;

    .ant-select {
      width: 100%;

      .ant-select-selector {
        background-color: #fff;
      }
    }
  }
`;
