import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Setting } from '../types';
import { IUser } from '@/types/user.model';
import { hasFeature } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useGetUserSettings, useUpdateUserSettings } from '../hooks';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import { Button, Checkbox, Drawer, Input, List, message, Select } from 'antd';

type UserSettingsDrawerProps = {
  visible: boolean;
  selectedSetting: Setting | null;
  onClose: () => void;
  className?: string;
};

const UserSettingsDrawer: FC<UserSettingsDrawerProps> = ({ visible, selectedSetting, onClose, className }) => {
  const { t } = useTranslation();
  const { drawerWidth } = useWindowSize();
  const { users, sections, userCategories, features } = useAppState();
  const { userSettings, isLoading: isLoadingUsers } = useGetUserSettings(
    visible
      ? selectedSetting?.name
      : undefined
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserTypes, setSelectedUserTypes] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const { updateUserSettings, isLoading } = useUpdateUserSettings(
    () => {
      message.success(t('settings.general.user-settings.settings-updated-successfully'));
      onClose();
    },
    (error: any) => {
      const errorMessage = error?.response?.message || t('settings.general.user-settings.error-occurred-while-updating-settings');
      message.error(errorMessage);
    },
  );

  useEffect(() => {
    if (!visible) {
      setSearchQuery('');
      setSelectedUserTypes([]);
      setSelectedSections([]);
      setSelectedUserIds([]);
    }
  }, [visible, selectedSetting]);

  const usersByRecordId = useMemo(() => {
    const map: Record<string, IUser> = {};
    users.forEach((user) => {
      if (user.recordId) map[user.recordId] = user;
    });
    return map;
  }, [users]);

  const baseUsers = useMemo(() => {
    let base = Object.keys(userSettings)
      .map((recordId) => usersByRecordId[recordId])
      .filter((user): user is IUser => Boolean(user) && !!user.active);

    if (selectedSetting && selectedSetting.userFilter) {
      base = base.filter((u) => selectedSetting.userFilter(u));
    }

    return base;
  }, [userSettings, usersByRecordId, selectedSetting]);

  const filteredUsers = useMemo(() => {
    let filtered = baseUsers;

    if (selectedUserTypes.length > 0) {
      filtered = filtered.filter((user) => selectedUserTypes.includes(user?.category?.id || ''));
    }

    if (selectedSections.length > 0) {
      filtered = filtered.filter((user) => {
        if (!user.sections || user.sections.length === 0) return false;
        return selectedSections.some((sectionId) => user?.sections?.includes(sectionId) || false);
      });
    }

    return filtered;
  }, [baseUsers, selectedUserTypes, selectedSections]);

  useEffect(() => {
    setSelectedUserIds(
      baseUsers.filter((user) => userSettings[user.recordId || ''] === true).map((user) => user.recordId || ''),
    );
  }, [baseUsers, userSettings]);

  const handleUserToggle = useCallback((userId: string) => {
    setSelectedUserIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  }, []);

  const visibleUserIds = useMemo(
    () => filteredUsers.map((user) => user.recordId || '').filter(Boolean),
    [filteredUsers],
  );
  const allVisibleSelected =
    visibleUserIds.length > 0 && visibleUserIds.every((id) => selectedUserIds.includes(id));

  const handleSelectAll = useCallback(() => {
    setSelectedUserIds((prev) =>
      allVisibleSelected
        ? prev.filter((id) => !visibleUserIds.includes(id))
        : Array.from(new Set([...prev, ...visibleUserIds])),
    );
  }, [allVisibleSelected, visibleUserIds]);

  const { toEnable, toDisable } = useMemo(() => {
    const enable = selectedUserIds.filter((recordId) => userSettings[recordId] !== true);
    const disable = baseUsers
      .map((user) => user.recordId || '')
      .filter((recordId) => userSettings[recordId] === true && !selectedUserIds.includes(recordId));
    return { toEnable: enable, toDisable: disable };
  }, [baseUsers, selectedUserIds, userSettings]);

  const handleEdit = useCallback(() => {
    if (!selectedSetting || (toEnable.length === 0 && toDisable.length === 0)) {
      return;
    }

    updateUserSettings({
      settingName: selectedSetting.name,
      toEnable,
      toDisable,
    });
  }, [selectedSetting, toEnable, toDisable, updateUserSettings]);

  return (
    <Drawer
      title={selectedSetting?.title}
      placement="right"
      visible={visible}
      onClose={onClose}
      width={drawerWidth}
      destroyOnClose={true}
      className="user-settings-drawer"
      footer={null}
    >
      <div className={className}>
        <div className={'section-title'}>{t('GLOBAL.FILTER')}</div>
        <Select
          mode="multiple"
          placeholder={t('GLOBAL.USER_CATEGORY_SHORT')}
          value={selectedUserTypes}
          onChange={setSelectedUserTypes}
          allowClear
          size={'large'}
          options={userCategories.map((c) => ({
            value: c.id,
            label: c.name,
          }))}
        />
        {hasFeature(features, FeatureSlug.SECTIONS) && (
          <Select
            mode="multiple"
            placeholder={t('GLOBAL.SECTIONS')}
            value={selectedSections}
            onChange={setSelectedSections}
            allowClear
            size={'large'}
            options={sections.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
          />
        )}
        <div className={'user-select-wrapper'}>
          <div className="users-header">
            <div className="users-counter">
              <span className="number">{selectedUserIds.length}</span>
              <span className="description">{t('GLOBAL.USER(S)')}</span>
            </div>
            <Button type="text" size="small" onClick={handleSelectAll}>
              {allVisibleSelected ? t('GLOBAL.DESELECT_ALL_USERS') : t('GLOBAL.SELECT_ALL_USERS')}
            </Button>
          </div>
          <Input
            placeholder={t('GLOBAL.SEARCH')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            allowClear
            size={'large'}
          />
          <List
            loading={isLoadingUsers}
            dataSource={filteredUsers.filter((u) =>
              searchQuery ? (u?.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) : true,
            )}
            renderItem={(user) => (
              <List.Item>
                <Checkbox
                  checked={selectedUserIds.includes(user.recordId || '')}
                  onChange={() => handleUserToggle(user.recordId || '')}
                >
                  {user.displayName}
                </Checkbox>
              </List.Item>
            )}
          />
        </div>
        <div className="actions-container">
          <div className="actions">
            <Button onClick={onClose} disabled={isLoading} size={'large'}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button
              type="primary"
              onClick={handleEdit}
              loading={isLoading}
              disabled={toEnable.length === 0 && toDisable.length === 0}
              size={'large'}
            >
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </div>
    </Drawer>
  );
};

export const UserSettingsDrawerStyled = styled(UserSettingsDrawer)`
  .ant-select {
    width: 100%;
    margin-bottom: 10px;
  }

  .ant-input-affix-wrapper {
    width: 100%;
    margin-bottom: 10px;
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 10px;
  }

  .user-select-wrapper {
    margin-top: 20px;

    .users-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;

      .users-counter {
        display: flex;
        flex-direction: column;
        color: ${colors.green};

        .number {
          font-size: 2em;
          line-height: 0.9em;
          font-weight: bold;
        }

        .description {
          font-size: 12px;
        }
      }
    }
  }
`;
