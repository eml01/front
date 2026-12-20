import React, { FC, useEffect, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Menu, Tooltip } from 'antd';
import { Tab } from '../types';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useWindowSize } from '@/hooks/use-window-size';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

type FieldOption = {
  label: string;
  value: string;
  tooltip?: string;
};

// Sous-nav : si tooltip present, icone info explicite a droite avec
// Tooltip ancre dessus. Couleur + taille explicites pour visibilite
// fiable sur tous les items (selected ou non).
const renderFieldLabel = (opt: FieldOption) =>
  opt.tooltip ? (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        width: '100%',
      }}
    >
      <span>{opt.label}</span>
      <Tooltip title={opt.tooltip} placement={'right'}>
        <span
          className={'sidemenu-tooltip-icon'}
          onClick={(e) => e.stopPropagation()}
          style={{
            display: 'inline-flex',
            cursor: 'help',
            color: '#9CA3AF',
            fontSize: 14,
          }}
        >
          <Icon icon={['fas', 'circle-info']} />
        </span>
      </Tooltip>
    </span>
  ) : (
    opt.label
  );

type SideMenuProps = {
  tab: Tab;
  fieldOptions?: FieldOption[];
  selectedField?: string;
  onFieldChange?: (value: string) => void;
  className?: string;
};

const FIELD_PREFIX = 'field__';

const SideMenu: FC<SideMenuProps> = ({ tab, fieldOptions, selectedField, onFieldChange, className }) => {
  const history = useHistory();
  const { t } = useTranslation();
  const { windowSize } = useWindowSize();

  type SideMenuItem = {
    labelKey: string;
    key: string;
    icon: IconProp;
    tab?: Tab;
    children?: { labelKey: string; key: Tab }[];
  };

  const items: SideMenuItem[] = [
    {
      labelKey: 'smart-analytics.planning-vs-clocking.title',
      key: 'category-working-time',
      icon: ['fas', 'up-right-and-down-left-from-center'],
      children: [
        {
          labelKey: 'smart-analytics.planning-vs-clocking.subnav.planned-vs-clocked',
          key: 'planned-vs-clocking',
        },
      ],
    },
    {
      labelKey: 'smart-analytics.turnover.category-title',
      key: 'category-turnover',
      icon: ['fas', 'money-bill-1'],
      children: [
        {
          labelKey: 'smart-analytics.sales-forecast-vs-actual-sales.title',
          key: 'sales-forecast-vs-actual-sales',
        },
      ],
    },
    {
      labelKey: 'smart-analytics.employee-costs.title',
      key: 'employee-costs',
      tab: 'employee-costs',
      icon: ['fas', 'users'],
    },
    {
      labelKey: 'smart-analytics.labour-cost-mix.title',
      key: 'labour-cost-mix',
      tab: 'labour-cost-mix',
      icon: ['fas', 'hammer'],
    },
    {
      labelKey: 'smart-analytics.productivity.title',
      key: 'productivity',
      tab: 'productivity',
      icon: ['fas', 'arrow-trend-up'],
    },
    {
      labelKey: 'smart-analytics.planning-adherence.title',
      key: 'planning-adherence',
      tab: 'planning-adherence',
      icon: ['fas', 'bullseye'],
    },
    {
      labelKey: 'smart-analytics.planning-operations.title',
      key: 'planning-operations',
      tab: 'planning-operations',
      icon: ['fas', 'calendar-week'],
    },
    {
      labelKey: 'smart-analytics.clocking-operations.title',
      key: 'clocking-operations',
      tab: 'clocking-operations',
      icon: ['fas', 'clock'],
    },
    {
      labelKey: 'smart-analytics.clocking-statistics.title',
      key: 'clocking-statistics',
      tab: 'clocking-statistics',
      icon: ['fas', 'chart-simple'],
    },
    // TODO: re-enable mobile-app-activity once the data sources are wired up.
    // {
    //   labelKey: 'smart-analytics.mobile-app-activity.title',
    //   key: 'mobile-app-activity',
    //   tab: 'mobile-app-activity',
    //   icon: ['fas', 'mobile-screen'],
    // },
    {
      labelKey: 'smart-analytics.hr.title',
      key: 'hr',
      tab: 'hr',
      icon: ['fas', 'person'],
    },
  ];

  const hasFields = fieldOptions && fieldOptions.length > 0;

  // Categorie parente du tab actif (si elle existe).
  const activeCategoryKey = items.find((i) => i.children?.some((c) => c.key === tab))?.key;

  const navigateToTab = (tabKey: string) => {
    history.push({
      pathname: `/app/smart-analytics/${tabKey}`,
      search: history.location.search,
    });
  };

  // openKeys : reflete uniquement la navigation actuelle (categorie active +
  // tab actif si fields). Les autres categories se ferment automatiquement
  // quand on clique sur un menu en dehors d'elles.
  const [openKeys, setOpenKeys] = useState<string[]>(activeCategoryKey ? [activeCategoryKey] : []);

  useEffect(() => {
    const next: string[] = [];
    if (activeCategoryKey) next.push(activeCategoryKey);
    if (hasFields) next.push(tab);
    setOpenKeys(next);
  }, [activeCategoryKey, hasFields, tab]);

  const menuItems = items.map((i) => {
    // Categorie : rendu en tant que parent avec ses sous-tabs.
    if (i.children) {
      return {
        key: i.key,
        icon: <Icon icon={i.icon} />,
        label: t(i.labelKey),
        // Click sur le titre de categorie -> navigue vers le 1er sous-tab.
        // L'expand/collapse du submenu est gere par onOpenChange (sans casser la nav).
        onTitleClick: () => {
          if (i.children?.[0]) navigateToTab(i.children[0].key);
        },
        children: i.children.map((child) => {
          const isActiveChildWithFields = child.key === tab && hasFields;
          if (isActiveChildWithFields) {
            return {
              key: child.key,
              label: t(child.labelKey),
              children: fieldOptions.map((opt) => ({
                key: `${FIELD_PREFIX}${opt.value}`,
                label: renderFieldLabel(opt),
              })),
            };
          }
          return {
            key: child.key,
            label: t(child.labelKey),
          };
        }),
      };
    }

    // Tab feuille avec field options actives.
    if (i.tab === tab && hasFields) {
      return {
        key: i.key,
        icon: <Icon icon={i.icon} />,
        label: t(i.labelKey),
        children: fieldOptions.map((opt) => ({
          key: `${FIELD_PREFIX}${opt.value}`,
          label: opt.label,
        })),
      };
    }

    // Tab feuille classique.
    return {
      key: i.key,
      icon: <Icon icon={i.icon} />,
      label: t(i.labelKey),
    };
  });

  const selectedKeys = hasFields && selectedField
    ? [`${FIELD_PREFIX}${selectedField}`]
    : [tab];

  return (
    <Menu
      mode={'inline'}
      selectedKeys={selectedKeys}
      openKeys={openKeys}
      className={className}
      inlineCollapsed={windowSize.innerWidth < 900}
      onOpenChange={(keys) => setOpenKeys(keys as string[])}
      onSelect={({ key }) => {
        if (key.startsWith(FIELD_PREFIX)) {
          onFieldChange?.(key.replace(FIELD_PREFIX, ''));
          return;
        }
        navigateToTab(key);
      }}
      items={menuItems}
    />
  );
};

export const SideMenuStyled = styled(SideMenu)`
  width: 350px;
  height: fit-content;
  border-radius: 12px;
  padding: 6px;
  border: 1px solid #E5E7EB;
  background: white;

  svg {
    margin-right: 6px;
  }

  &.ant-menu-inline-collapsed {
    width: 55px;

    .ant-menu-item {
      padding: 0 calc(50% / 2);
    }
  }

  /* Items de premier niveau : 14px. */
  > .ant-menu-item,
  > .ant-menu-submenu > .ant-menu-submenu-title {
    font-size: 14px !important;
  }

  .ant-menu-item {
    border: none !important;
    border-radius: 8px;
    margin-bottom: 2px;
    transition: background-color 0.2s ease;
  }

  .ant-menu-item-selected {
    background: linear-gradient(135deg, ${colors.green}, #00C464) !important;
    color: white;
    box-shadow: 0 2px 8px rgba(0, 166, 81, 0.25);

    &::after {
      border-right-color: ${colors.green};
    }
  }

  /* SubMenu titles : meme style que les items feuilles (noir, poids normal,
   * meme padding/margin pour aligner les icones et le texte). */
  .ant-menu-submenu > .ant-menu-submenu-title {
    border: none !important;
    border-radius: 8px;
    margin: 4px 0 8px !important;
    padding: 0 16px 0 24px !important;
    text-transform: none !important;
    font-weight: normal !important;
    letter-spacing: normal !important;
    color: rgba(0, 0, 0, 0.85) !important;

    .anticon,
    svg {
      color: inherit !important;
    }
  }

  /* Etat ouvert (sans enfant actif) : pas de couleur primaire, comme un item normal. */
  .ant-menu-submenu-open:not(.ant-menu-submenu-selected) > .ant-menu-submenu-title {
    color: rgba(0, 0, 0, 0.85) !important;
    background: transparent !important;

    .anticon,
    svg {
      color: inherit !important;
    }
  }

  /* Cache le chevron par defaut sur les sous-menus pour matcher les items feuilles. */
  .ant-menu-submenu-arrow {
    display: none !important;
  }

  /* Active SubMenu header (categorie dont un enfant est actif). */
  .ant-menu-submenu-selected > .ant-menu-submenu-title {
    background: linear-gradient(135deg, ${colors.green}, #00C464) !important;
    color: white !important;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 166, 81, 0.25);

    .anticon,
    svg {
      color: white !important;
    }
  }

  /* Sous-items (categorie -> sous-tab, ou tab -> field) : 13px. */
  .ant-menu-sub.ant-menu-inline {
    background: transparent !important;

    .ant-menu-item,
    .ant-menu-submenu > .ant-menu-submenu-title {
      height: 32px;
      line-height: 32px;
      font-size: 13px !important;
      color: #6B7280;
      border-radius: 6px;
      margin-bottom: 1px;
      padding-left: 44px !important;
    }

    .ant-menu-item {
      &.ant-menu-item-selected {
        background: rgba(0, 166, 81, 0.08) !important;
        color: ${colors.green} !important;
        font-weight: 600;
        box-shadow: none;
      }

      &:hover:not(.ant-menu-item-selected) {
        background: #F3F4F6 !important;
        color: #374151;
      }
    }
  }
`;
