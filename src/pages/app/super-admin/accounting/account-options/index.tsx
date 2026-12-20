import ContainerView from '@/layouts/ContainerView';
import ImpersonateButton from '@/pages/app/components/ImpersonateButton';
import { handleError } from '@/utils';
import { Checkbox, Empty, Input, Select, Spin } from 'antd';
import { CheckboxChangeEvent } from 'antd/lib/checkbox';
import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import {
  AccountOption,
  CapabilityItem,
  GetAccountCapabilitiesResponse,
  getAccountCapabilities,
  getAccounts,
  updateAccountCapability,
} from './api';

interface Props {
  className?: string;
}

interface RenderGroup {
  category: string;
  items: CapabilityItem[];
}

interface RenderSection {
  key: string;
  label: string;
  total: number;
  groups: RenderGroup[];
}

// Marketplace categories that should never be shown on this page.
// Covers the token variants used across the app (e.g. pay/payroll, training/trainings).
const HIDDEN_CATEGORIES = new Set([
  'TRAINING',
  'TRAININGS',
  'PAYROLL',
  'PAY',
  'PRODUCTIVITY',
  'DATA_SYNC',
]);
const normalizeCategory = (category: string) => category.trim().toUpperCase().replace(/[\s-]+/g, '_');

const SuperAdminAccountingAccountOptions: React.FC<Props> = ({ className }) => {
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | undefined>(undefined);
  const [data, setData] = useState<GetAccountCapabilitiesResponse | null>(null);
  const [loadingCaps, setLoadingCaps] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    setLoadingAccounts(true);
    getAccounts()
      .then((list) => {
        if (mounted) setAccounts(list);
      })
      .catch(handleError)
      .finally(() => {
        if (mounted) setLoadingAccounts(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadCapabilities = (accountId: string) => {
    setLoadingCaps(true);
    setData(null);
    getAccountCapabilities(accountId)
      .then(setData)
      .catch(handleError)
      .finally(() => setLoadingCaps(false));
  };

  const onSelectAccount = (accountId: string) => {
    setSelectedAccountId(accountId);
    setSearch('');
    loadCapabilities(accountId);
  };

  const handleToggle = async (item: CapabilityItem, checked: boolean) => {
    if (!selectedAccountId || !data) return;

    const savingKey = `${item.type}:${item.key}`;
    setSaving((prev) => ({ ...prev, [savingKey]: true }));

    // Optimistic update.
    setData((prev) => applyToggle(prev, item, checked));

    try {
      await updateAccountCapability(selectedAccountId, {
        type: item.type,
        key: item.key,
        enabled: checked,
      });
    } catch (error) {
      // Revert on failure.
      setData((prev) => applyToggle(prev, item, !checked));
      handleError(error);
    } finally {
      setSaving((prev) => {
        const next = { ...prev };
        delete next[savingKey];
        return next;
      });
    }
  };

  const noCustomer = !!data && !data.account.has_customer;

  // Sections to render (in order). Account flags are intentionally excluded.
  const renderedSections = useMemo<RenderSection[]>(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    const result: RenderSection[] = [];

    ['features', 'marketplace'].forEach((key) => {
      const section = data.sections.find((s) => s.key === key);
      if (!section) return;

      const isMarketplace = section.key === 'marketplace';
      const filtered = section.items.filter((i) => {
        const category = i.group && i.group.trim() ? i.group : 'Other';
        // Hidden categories only apply to the marketplace list.
        if (isMarketplace && HIDDEN_CATEGORIES.has(normalizeCategory(category))) return false;
        if (!term) return true;
        return (
          i.label.toLowerCase().includes(term) ||
          (i.company || '').toLowerCase().includes(term) ||
          (i.group || '').toLowerCase().includes(term)
        );
      });

      const byCategory: Record<string, CapabilityItem[]> = {};
      filtered.forEach((item) => {
        const category = item.group && item.group.trim() ? item.group : 'Other';
        if (!byCategory[category]) byCategory[category] = [];
        byCategory[category].push(item);
      });

      const groups = Object.keys(byCategory)
        .sort((a, b) => a.localeCompare(b))
        .map((category) => ({ category, items: byCategory[category] }));

      result.push({ key: section.key, label: section.label, total: filtered.length, groups });
    });

    return result;
  }, [data, search]);

  const totalAll = useMemo(
    () => renderedSections.reduce((sum, s) => sum + s.total, 0),
    [renderedSections],
  );

  return (
    <ContainerView>
      <div className={className}>
        <div className="page-head">
          <h2>Account options</h2>
          <p className="subtitle">
            Enable or disable each feature, module or marketplace app for a specific account, grouped by type. Toggles
            here grant access without billing the account.
          </p>
        </div>

        <div className="controls">
          <Select
            showSearch
            allowClear
            loading={loadingAccounts}
            size="large"
            className="account-select"
            placeholder="Select an account (by company, email or id)"
            value={selectedAccountId}
            onChange={(value?: string) => (value ? onSelectAccount(value) : setSelectedAccountId(undefined))}
            optionFilterProp="label"
            filterOption={(input, option) =>
              String((option && option.label) || '')
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            options={accounts.map((account) => ({
              value: account.id,
              label: `${account.company} · ${account.email || '—'} · #${account.id}`,
            }))}
          />

          {data ? (
            <Input.Search
              allowClear
              size="large"
              className="filter-input"
              placeholder="Filter capabilities"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          ) : null}

          {data ? (
            <ImpersonateButton
              accountId={data.account.id}
              departmentId={data.account.department_id || ''}
              size="large"
            >
              Impersonate
            </ImpersonateButton>
          ) : null}
        </div>

        {loadingCaps ? (
          <div className="loader">
            <Spin size="large" />
          </div>
        ) : !selectedAccountId ? (
          <Empty className="empty" description="Select an account to manage its options" />
        ) : totalAll === 0 ? (
          <Empty className="empty" description="No matching capability" />
        ) : (
          renderedSections.map((section) => (
            <div className="cap-group" key={section.key}>
              <h2 className="group-title">{section.label}</h2>

              {section.key === 'features' && noCustomer ? (
                <p className="warning">This account has no accounting customer: feature toggles are unavailable.</p>
              ) : null}

              {section.total === 0
                ? <p className="no-match">No matching capability</p>
                : section.groups.map((group) => (
                    <section className="capability-section" key={`${section.key}:${group.category}`}>
                      <div className="section-head">
                        <h3>{group.category}</h3>
                        <span className="count">{group.items.length}</span>
                      </div>

                      <div className="grid">
                        {group.items.map((item) => {
                          const savingKey = `${item.type}:${item.key}`;
                          const disabled = !!saving[savingKey] || (item.type === 'feature' && noCustomer);
                          return (
                            <label className={`cap-item${item.enabled ? ' is-on' : ''}`} key={savingKey}>
                              <Checkbox
                                checked={item.enabled}
                                disabled={disabled}
                                onChange={(e: CheckboxChangeEvent) => handleToggle(item, e.target.checked)}
                              />
                              <span className="cap-label">{item.label}</span>
                              {item.source === 'pack' ? <span className="cap-company">pack</span> : null}
                              {item.company ? <span className="cap-company">{item.company}</span> : null}
                            </label>
                          );
                        })}
                      </div>
                    </section>
                  ))}
            </div>
          ))
        )}
      </div>
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingAccountOptions)`
  padding: 28px 32px 56px;

  .page-head h2 {
    margin-bottom: 4px;
    font-weight: 600;
  }
  .subtitle {
    color: #6b7280;
    margin-bottom: 20px;
    max-width: 720px;
  }

  .controls {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .account-select {
    width: 460px;
    max-width: 100%;
  }
  .filter-input {
    width: 280px;
    max-width: 100%;
  }

  .cap-group {
    margin-bottom: 8px;
  }
  .group-title {
    font-size: 18px;
    font-weight: 600;
    color: #111827;
    margin: 24px 0 12px;
  }
  .warning {
    color: #b45309;
    background: #fff7ed;
    border: 1px solid #fed7aa;
    padding: 8px 12px;
    border-radius: 8px;
    margin-bottom: 12px;
  }

  .loader {
    display: flex;
    justify-content: center;
    padding: 64px 0;
  }
  .empty {
    padding: 64px 0;
  }

  .capability-section {
    background: #fff;
    border: 1px solid #eceff3;
    border-radius: 10px;
    padding: 18px 20px 20px;
    margin-bottom: 20px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
  }
  .section-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f1f3f5;
  }
  .section-head h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #374151;
  }
  .section-head .count {
    font-size: 12px;
    font-weight: 600;
    color: #6b7280;
    background: #f3f4f6;
    border-radius: 10px;
    padding: 1px 9px;
  }
  .no-match {
    color: #9ca3af;
    margin: 0;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 24px;
    row-gap: 2px;
  }
  @media (max-width: 1180px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 720px) {
    .grid {
      grid-template-columns: 1fr;
    }
  }

  .cap-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 8px;
    cursor: pointer;
    min-width: 0;
    transition: background 0.12s ease;
  }
  .cap-item:hover {
    background: #f7f8fa;
  }
  .cap-item.is-on .cap-label {
    color: #111827;
    font-weight: 500;
  }
  .cap-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #4b5563;
  }
  .cap-company {
    flex-shrink: 0;
    font-size: 11px;
    color: #9ca3af;
    max-width: 40%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

function applyToggle(
  prev: GetAccountCapabilitiesResponse | null,
  item: CapabilityItem,
  checked: boolean,
): GetAccountCapabilitiesResponse | null {
  if (!prev) return prev;
  return {
    ...prev,
    sections: prev.sections.map((section) => ({
      ...section,
      items: section.items.map((i) =>
        i.type === item.type && i.key === item.key ? { ...i, enabled: checked } : i,
      ),
    })),
  };
}
