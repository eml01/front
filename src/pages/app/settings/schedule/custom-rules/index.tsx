import React, { FC, useMemo, useState } from 'react';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Button, Dropdown, Input, Menu, message, Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { CustomRulesList, CustomRuleDrawer } from './components';
import { useCustomRules, useCustomRulesVocabulary } from './hooks';
import { updateCustomRule } from './api';
import { CustomRule } from './types';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { isForbiddenError, sortRules } from './utils';

type CustomRulesProps = {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
};

const CustomRules: FC<CustomRulesProps> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();

  const enabled = !!currentSettings?.schedule?.custom_rules_enabled;
  const [saving, setSaving] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const setEnabled = (value: boolean) => {
    setSaving(true);
    updateCurrentSettings({ schedule: { custom_rules_enabled: value } } as unknown as IDepartmentSettings)
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  const { vocabulary, isLoading: vocabLoading } = useCustomRulesVocabulary(enabled);
  const { rules, loading: rulesLoading } = useCustomRules(enabled && !!vocabulary);

  const [filter, setFilter] = useState('');
  const [selectedRule, setSelectedRule] = useState<CustomRule | undefined | null>(null);

  const filteredRules = useMemo(
    () => sortRules(rules.filter((r) => r.name.toLowerCase().includes(filter.toLowerCase()))),
    [rules, filter],
  );

  const setAllActive = async (active: boolean) => {
    const targets = rules.filter((r) => r.active !== active);
    if (!targets.length) return;
    setBulkBusy(true);
    try {
      await Promise.all(targets.map((r) => updateCustomRule(r.id, { active })));
      message.success(t('custom-rules.bulk-updated'));
    } catch (error) {
      if (isForbiddenError(error)) message.warning(t('custom-rules.errors.moved'));
      else handleError(error);
    } finally {
      setBulkBusy(false);
      client.invalidateQueries({ queryKey: ['custom-rules'] });
    }
  };

  const notAvailable = enabled && !vocabLoading && !vocabulary;
  const showRules = enabled && !!vocabulary;

  const bulkMenu = (
    <Menu>
      <Menu.Item key="enable" onClick={() => setAllActive(true)}>
        {t('custom-rules.enable-all')}
      </Menu.Item>
      <Menu.Item key="disable" onClick={() => setAllActive(false)}>
        {t('custom-rules.disable-all')}
      </Menu.Item>
    </Menu>
  );

  return (
    <div className={className}>
      <header className="page-header">
        <div className="page-title">
          <h2>{t('custom-rules.title')}</h2>
          <p className="subtitle">{t('custom-rules.page-description')}</p>
        </div>
      </header>

      <div className="enable-bar">
        <div className="enable-text">
          <span className="enable-label">{t('custom-rules.settings.label')}</span>
          <span className="enable-desc">{t('custom-rules.settings.description')}</span>
        </div>
        <Switch checked={enabled} loading={saving} disabled={!currentSettings} onChange={(v) => setEnabled(v)} />
      </div>

      {notAvailable && <div className="notice">{t('custom-rules.not-available')}</div>}

      {showRules && (
        <>
          <div className="toolbar">
            <Input
              allowClear
              placeholder={t('GLOBAL.SEARCH')}
              suffix={<Icon icon={['fas', 'magnifying-glass']} />}
              onChange={(e) => setFilter(e.target.value)}
              style={{ width: 240 }}
            />
            <div className="toolbar-actions">
              <Dropdown overlay={bulkMenu} trigger={['click']}>
                <Button type="default" loading={bulkBusy} title={t('custom-rules.bulk-actions')}>
                  <Icon icon={['fas', 'toggle-on']} />
                </Button>
              </Dropdown>
              <Button type="primary" onClick={() => setSelectedRule(undefined)}>
                + {t('custom-rules.create')}
              </Button>
            </div>
          </div>

          <CustomRulesList
            rules={filteredRules}
            loading={vocabLoading || rulesLoading}
            vocabulary={vocabulary}
            onEdit={(rule) => setSelectedRule(rule)}
          />
          <CustomRuleDrawer
            rule={selectedRule}
            vocabulary={vocabulary}
            nightStart={currentSettings?.general?.nightshift_start}
            nightEnd={currentSettings?.general?.nightshift_end}
            onClose={() => setSelectedRule(null)}
          />
        </>
      )}
    </div>
  );
};

export default styled(CustomRules)`
  display: flex;
  flex-direction: column;
  gap: 16px;

  .page-title h2 {
    margin: 0;
    font-weight: 600;
  }

  .page-title .subtitle {
    color: #888;
    margin: 4px 0 0 0;
    max-width: 640px;
  }

  .enable-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    padding: 14px 24px;
  }

  .enable-bar .enable-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .enable-bar .enable-label {
    font-weight: 600;
    color: #1f2937;
  }

  .enable-bar .enable-desc {
    color: #888;
    font-size: 12px;
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .toolbar .ant-input-affix-wrapper,
  .toolbar .ant-input-affix-wrapper .ant-input {
    background: #fff;
  }

  .notice {
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    padding: 24px;
    color: #666;
  }
`;
