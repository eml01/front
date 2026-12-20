import React, { FC, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Checkbox, Input, Popover } from 'antd';
import { useTranslation } from 'react-i18next';
import { getAccountSelectOptions } from '../utils';
import { AccountLevel, V4AccountsForUser } from '../types';

type AccountLevelSelectProps = {
  accounts: V4AccountsForUser;
  values: string[];
  nameByIds: Record<string, string>;
  onChange: (value: string[]) => void;
  accountLevel: AccountLevel;
  className?: string;
};

const AccountLevelSelect: FC<AccountLevelSelectProps> = ({
  values,
  onChange,
  accountLevel,
  nameByIds,
  accounts,
  className,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filterValue, setFilterValue] = useState('');

  const translationByAccountLevel: { [key in AccountLevel]: string } = {
    section: t('general.section-plural'),
    account: t('general.account-plural'),
    department: t('general.department-plural'),
  };

  const options = getAccountSelectOptions(accounts, accountLevel, filterValue.toLowerCase());

  const flatOptions = accountLevel === 'account'
    ? (options ?? [])
    : (options ?? []).flatMap((group: any) => group.children ?? []);

  const allKeys = flatOptions.map((o: any) => o.key);
  const allSelected = allKeys.length > 0 && allKeys.every((k: string) => values.includes(k));

  const toggleAll = () => {
    if (allSelected) {
      onChange([]);
    } else {
      onChange(allKeys);
    }
  };

  const toggleItem = (key: string) => {
    if (values.includes(key)) {
      onChange(values.filter((v) => v !== key));
    } else {
      onChange([...values, key]);
    }
  };

  const renderItems = () => {
    if (accountLevel === 'account') {
      return (options ?? []).map((item: any) => (
        <div
          key={item.key}
          className={`select-item ${values.includes(item.key) ? 'selected' : ''}`}
          onClick={() => toggleItem(item.key)}
        >
          <Checkbox checked={values.includes(item.key)} />
          <span className={'item-label'}>{item.label}</span>
        </div>
      ));
    }

    return (options ?? []).map((group: any) => (
      <div key={group.key} className={'select-group'}>
        <div className={'group-title'}>{group.label}</div>
        {(group.children ?? []).map((item: any) => (
          <div
            key={item.key}
            className={`select-item ${values.includes(item.key) ? 'selected' : ''}`}
            onClick={() => toggleItem(item.key)}
          >
            <Checkbox checked={values.includes(item.key)} />
            <span className={'item-label'}>{item.label}</span>
          </div>
        ))}
      </div>
    ));
  };

  return (
    <Popover
      className={className}
      trigger={['click']}
      visible={open}
      placement={'bottomLeft'}
      onVisibleChange={(visible) => {
        setOpen(visible);
        if (!visible) setFilterValue('');
      }}
      getPopupContainer={(trigger) => trigger}
      content={
        <div className={'select-dropdown'}>
          <Input
            type={'text'}
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            className={'filter-input'}
            placeholder={t('GLOBAL.FILTER')}
            prefix={<Icon icon={['fas', 'magnifying-glass']} style={{ color: '#9CA3AF', fontSize: 12 }} />}
            allowClear
          />
          <div className={'select-all-row'} onClick={toggleAll}>
            <Checkbox checked={allSelected} indeterminate={values.length > 0 && !allSelected} />
            <span className={'item-label'}>
              {allSelected ? t('GLOBAL.DESELECT_ALL') : t('GLOBAL.SELECT_ALL')}
            </span>
            <span className={'count-badge'}>{values.length}/{allKeys.length}</span>
          </div>
          <div className={'items-list'}>
            {renderItems()}
          </div>
        </div>
      }
    >
      <span className={'trigger'}>
        <span className={'count'}>{values.length}</span>
        {translationByAccountLevel[accountLevel]}
        <Icon icon={['fas', 'chevron-down']} style={{ fontSize: 10 }} />
      </span>
    </Popover>
  );
};

export const AccountLevelSelectStyled = styled(AccountLevelSelect)`
  display: flex;
  align-items: center;
  min-height: 100%;
  gap: 5px;
  cursor: pointer;
  padding: 0 10px;
  border-radius: 8px;
  background-color: white;
  border: 1px solid ${colors.greyLight};

  .trigger {
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }

  .count {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 20px;
    height: 20px;
    padding: 0 4px;
    color: white;
    border-radius: 4px;
    background: ${colors.green};
    font-size: 12px;
    font-weight: 600;
  }

  .ant-popover {
    padding: 0;
    min-width: 280px;

    .ant-popover-inner {
      border-radius: 10px;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.12);
    }

    .ant-popover-arrow {
      display: none;
    }

    .ant-popover-inner-content {
      padding: 0;
    }
  }

  .select-dropdown {
    .filter-input {
      border: none;
      border-bottom: 1px solid #F3F4F6;
      border-radius: 0;
      padding: 10px 12px;
      font-size: 13px;

      &:focus, &.ant-input-affix-wrapper-focused {
        box-shadow: none;
      }

      .ant-input {
        font-size: 13px;
      }
    }

    .select-all-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      cursor: pointer;
      border-bottom: 1px solid #F3F4F6;
      font-size: 13px;
      font-weight: 500;
      color: #374151;

      &:hover {
        background: #F9FAFB;
      }

      .count-badge {
        margin-left: auto;
        font-size: 11px;
        color: #9CA3AF;
        font-weight: 400;
      }
    }

    .items-list {
      max-height: 280px;
      overflow-y: auto;
      padding: 4px 0;
    }

    .select-group {
      .group-title {
        font-size: 11px;
        font-weight: 600;
        color: #9CA3AF;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        padding: 8px 12px 4px;
      }
    }

    .select-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      cursor: pointer;
      font-size: 13px;
      color: #374151;
      transition: background 0.1s ease;

      &:hover {
        background: #F9FAFB;
      }

      &.selected {
        color: ${colors.green};
        font-weight: 500;
      }

      .item-label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ant-checkbox-checked .ant-checkbox-inner {
        background-color: ${colors.green};
        border-color: ${colors.green};
      }
    }
  }
`;
