import React, { FC, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { Avatar, Checkbox, Input, Select, Spin, Switch, message } from 'antd';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faBell, faCommentDots, faMobileScreen, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { useTranslation } from 'react-i18next';
import colors from '@/styles/colors';
import { useQueryClient } from '@tanstack/react-query';
import { useGetNotificationGroups, useGetAllUsersNotifications } from '../hooks';
import { bulkSaveUserNotifications, updateUserGroupNotification } from '../api';
import { NotificationChannelType, V4UserNotifications } from '../types';
import { channelsInfoByName } from '../utils';
import { Link } from 'react-router-dom';
import { useAppState } from '@/hooks/use-app-state';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import AllNotificationsMatrix from './AllNotificationsMatrix';

const ALL_GROUPS_ID = -1;

const CHANNEL_ICONS: Record<string, IconDefinition> = {
  mail: faEnvelope,
  push: faMobileScreen,
  database: faBell,
  sms: faCommentDots,
};

const CHANNELS: NotificationChannelType[] = ['mail', 'push', 'database', 'sms'];

type Props = { className?: string };

const BulkNotificationManager: FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { users: appUsers, userCategories, sections, features, activeDepartmentId, loadingUserCategories, loadingSections } = useAppState();

  const [activeGroupId, setActiveGroupId] = useState<number | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserTypes, setSelectedUserTypes] = useState<string[]>([]);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const [localState, setLocalState] = useState<Record<string, V4UserNotifications>>({});
  const [dirtyUserIds, setDirtyUserIds] = useState<Set<string>>(new Set());
  // Tracks per-user General-group enabled changes pending save (saved via a
  // separate endpoint that only touches `enabled`, never overwrites settings).
  const [pendingGeneralToggles, setPendingGeneralToggles] = useState<Map<string, boolean>>(new Map());
  const [isSaving, setIsSaving] = useState(false);
  const [savingUserIds, setSavingUserIds] = useState<Set<string>>(new Set());
  const [allStatus, setAllStatus] = useState<{ saving: boolean; dirty: number }>({ saving: false, dirty: 0 });
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Map recordId → app-state user for role/category/sections cross-reference
  const appUserMap = useMemo(
    () => new Map(appUsers.map((u) => [u.recordId, u])),
    [appUsers],
  );

  const { notificationGroups, isLoading: loadingGroups } = useGetNotificationGroups();
  // Sort so General (group 0) is always first
  const visibleGroups = useMemo(
    () => [...notificationGroups].sort((a, b) => a.notificationPreferenceGroup - b.notificationPreferenceGroup),
    [notificationGroups],
  );

  const isGeneralView = activeGroupId === 0;
  const isAllView = activeGroupId === ALL_GROUPS_ID;

  useEffect(() => {
    if (visibleGroups.length > 0 && activeGroupId === null) {
      setActiveGroupId(visibleGroups[0].notificationPreferenceGroup);
    }
  }, [visibleGroups, activeGroupId]);

  const { users: allUsers, isLoading: loadingUsers } = useGetAllUsersNotifications(isAllView ? null : activeGroupId);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (searchQuery && !u.fullName.toLowerCase().includes(searchQuery.toLowerCase())) return false;

      const appUser = appUserMap.get(u.userRecordId);
      if (!appUser) return true; // keep if not in app state (shouldn't happen)

      if (selectedUserTypes.length > 0 && !selectedUserTypes.includes(appUser.category?.id || '')) return false;

      if (selectedSections.length > 0) {
        if (!appUser.sections || appUser.sections.length === 0) return false;
        if (!selectedSections.some((s) => appUser.sections?.includes(s))) return false;
      }

      return true;
    });
  }, [allUsers, searchQuery, selectedUserTypes, selectedSections, appUserMap]);

  const activeGroupDef = useMemo(
    () => visibleGroups.find((g) => g.notificationPreferenceGroup === activeGroupId),
    [visibleGroups, activeGroupId],
  );

  // For General view: channel cells are never blocked.
  // For other views: block when the general group or current group is disabled, OR
  // when the specific channel is not enabled in the user's General group settings
  // (availableChannels = channels that are active in the user's General group).
  const getCellBlocked = (user: V4UserNotifications, channel: NotificationChannelType) => {
    if (isGeneralView) return false;
    if (!user.generalNotificationGroupEnabled || !user.enabled) return true;
    return !user.availableChannels.includes(channel);
  };

  const getRowMuted = (user: V4UserNotifications) =>
    isGeneralView ? !user.enabled : !user.generalNotificationGroupEnabled;

  // Seed (or re-seed after a refetch) local state from server data.
  // Users with pending edits (dirty group prefs or pending general toggles)
  // are skipped so their optimistic values are preserved until saved.
  const dirtyUserIdsRef = React.useRef(dirtyUserIds);
  dirtyUserIdsRef.current = dirtyUserIds;
  const pendingGeneralTogglesRef = React.useRef(pendingGeneralToggles);
  pendingGeneralTogglesRef.current = pendingGeneralToggles;

  useEffect(() => {
    if (allUsers.length === 0) return;
    setLocalState((prev) => {
      const next = { ...prev };
      allUsers.forEach((user) => {
        if (
          !dirtyUserIdsRef.current.has(user.userRecordId) &&
          !pendingGeneralTogglesRef.current.has(user.userRecordId)
        ) {
          next[user.userRecordId] = JSON.parse(JSON.stringify(user));
        }
      });
      return next;
    });
  }, [allUsers]);

  const handleGroupChange = async (key: string) => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    if (dirtyUserIds.size > 0 || pendingGeneralToggles.size > 0) {
      await handleSave();
    }
    setActiveGroupId(Number(key));
    setLocalState({});
    setDirtyUserIds(new Set());
    setPendingGeneralToggles(new Map());
    setSelectedUserIds(new Set());
    setAllStatus({ saving: false, dirty: 0 });
  };

  // ─── Cell-level toggle (non-General groups) ────────────────────────────
  const toggleCell = useCallback(
    (userId: string, prefKey: string, channel: NotificationChannelType, isOn: boolean) => {
      setLocalState((prev) => {
        const user = prev[userId];
        if (!user) return prev;
        const prefIdx = user.preferences.findIndex((p) => p.notificationPreference === prefKey);
        if (prefIdx === -1) return prev;
        const pref = user.preferences[prefIdx];
        const newChannels = isOn
          ? pref.channels.filter((c) => c !== channel)
          : [...pref.channels, channel];
        const newPrefs = [...user.preferences];
        newPrefs[prefIdx] = { ...pref, channels: newChannels };
        return { ...prev, [userId]: { ...user, preferences: newPrefs } };
      });
      setDirtyUserIds((prev) => new Set([...prev, userId]));
    },
    [],
  );

  // ─── General-view cell toggle — toggles pref `enabled` (not channels) ──
  // In the General group each preference IS the delivery channel (mail pref =
  // email channel, sms pref = sms channel, …). The backend derives
  // `availableChannels` from `pref.enabled`, so toggling `channels` alone
  // would leave `enabled` unchanged and the channel would still appear
  // available in other groups. We keep `channels` in sync as a side-effect.
  const toggleGeneralPref = useCallback(
    (userId: string, prefKey: string, currentEnabled: boolean) => {
      const newEnabled = !currentEnabled;
      setLocalState((prev) => {
        const user = prev[userId];
        if (!user) return prev;
        const prefIdx = user.preferences.findIndex((p) => p.notificationPreference === prefKey);
        if (prefIdx === -1) return prev;
        const pref = user.preferences[prefIdx];
        // Restore defaultChannels when re-enabling so the pref is fully active;
        // clear channels when disabling so the stored JSON is internally consistent.
        const defaultChs = (activeGroupDef?.preferences.find(
          (p) => p.notificationPreference === prefKey,
        )?.defaultChannels ?? []) as NotificationChannelType[];
        const newPrefs = [...user.preferences];
        newPrefs[prefIdx] = { ...pref, enabled: newEnabled, channels: newEnabled ? defaultChs : [] };
        return { ...prev, [userId]: { ...user, preferences: newPrefs } };
      });
      setDirtyUserIds((prev) => new Set([...prev, userId]));
    },
    [activeGroupDef],
  );

  const toggleGroupEnabled = useCallback((userId: string, isOn: boolean) => {
    setLocalState((prev) => {
      const user = prev[userId];
      if (!user) return prev;
      return { ...prev, [userId]: { ...user, enabled: !isOn } };
    });
    setDirtyUserIds((prev) => new Set([...prev, userId]));
  }, []);

  // ─── General group enabled — deferred (flushed on Save like other changes) ──
  const toggleGeneralEnabled = useCallback((userId: string, currentValue: boolean) => {
    const newValue = !currentValue;
    setLocalState((prev) => {
      const user = prev[userId];
      if (!user) return prev;
      return { ...prev, [userId]: { ...user, generalNotificationGroupEnabled: newValue } };
    });
    setPendingGeneralToggles((prev) => new Map(prev).set(userId, newValue));
  }, []);

  // ─── Bulk selection ─────────────────────────────────────────────────────
  const allSelected = filteredUsers.length > 0 && filteredUsers.every((u) => selectedUserIds.has(u.userRecordId));

  const toggleUser = (userId: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      next.has(userId) ? next.delete(userId) : next.add(userId);
      return next;
    });
  };

  const toggleAllUsers = () => {
    setSelectedUserIds(allSelected ? new Set() : new Set(filteredUsers.map((u) => u.userRecordId)));
  };

  const targets = useMemo(() => {
    const base =
      selectedUserIds.size > 0 ? filteredUsers.filter((u) => selectedUserIds.has(u.userRecordId)) : filteredUsers;
    return base.filter((u) => !savingUserIds.has(u.userRecordId));
  }, [filteredUsers, selectedUserIds, savingUserIds]);

  // ─── Bulk column toggle (one channel across targets) ────────────────────
  const handleColumnToggle = useCallback(
    (prefKey: string, channel: NotificationChannelType) => {
      let onCount = 0;
      let eligibleCount = 0;
      targets.forEach((u) => {
        const user = localState[u.userRecordId] || u;
        const pref = user.preferences.find((p) => p.notificationPreference === prefKey);
        if (!pref) return; // user's role doesn't include this preference
        eligibleCount++;
        if (pref.channels.includes(channel)) onCount++;
      });
      // Turn all on when any are off; turn all off when all are on.
      const newVal = eligibleCount === 0 || onCount < eligibleCount;

      setLocalState((prev) => {
        const next = { ...prev };
        targets.forEach((u) => {
          const user = next[u.userRecordId] ? { ...next[u.userRecordId] } : JSON.parse(JSON.stringify(u));
          const prefIdx = user.preferences.findIndex((p) => p.notificationPreference === prefKey);
          if (prefIdx === -1) return;
          const pref = user.preferences[prefIdx];
          const newChannels = newVal
            ? [...new Set([...pref.channels, channel])]
            : pref.channels.filter((c) => c !== channel);
          const newPrefs = [...user.preferences];
          newPrefs[prefIdx] = { ...pref, channels: newChannels };
          next[u.userRecordId] = { ...user, preferences: newPrefs };
        });
        return next;
      });
      setDirtyUserIds((prev) => new Set([...prev, ...targets.map((u) => u.userRecordId)]));
    },
    [targets, localState],
  );

  // ─── Bulk row toggle (preference column header click) ───────────────────
  const handleRowToggle = useCallback(
    (prefKey: string) => {
      const groupPref = activeGroupDef?.preferences.find((p) => p.notificationPreference === prefKey);
      if (!groupPref) return;

      if (isGeneralView) {
        // General view: toggle pref `enabled` across targets (same logic as
        // toggleGeneralPref but bulk). `enabled` is the source of truth for
        // availableChannels in other groups; channels are kept in sync.
        let onCount = 0;
        targets.forEach((u) => {
          const pref = (localState[u.userRecordId] || u).preferences.find(
            (p) => p.notificationPreference === prefKey,
          );
          if (pref?.enabled) onCount++;
        });
        const newVal = onCount < targets.length;

        setLocalState((prev) => {
          const next = { ...prev };
          targets.forEach((u) => {
            const user = next[u.userRecordId] ? { ...next[u.userRecordId] } : JSON.parse(JSON.stringify(u));
            const prefIdx = user.preferences.findIndex((p) => p.notificationPreference === prefKey);
            if (prefIdx === -1) return;
            const pref = user.preferences[prefIdx];
            const newPrefs = [...user.preferences];
            newPrefs[prefIdx] = {
              ...pref,
              enabled: newVal,
              channels: newVal ? groupPref.defaultChannels : [],
            };
            next[u.userRecordId] = { ...user, preferences: newPrefs };
          });
          return next;
        });
      } else {
        // Non-General view: toggle channels (delivery mechanisms for this pref).
        let onCount = 0,
          total = 0;
        targets.forEach((u) => {
          const user = localState[u.userRecordId] || u;
          const pref = user.preferences.find((p) => p.notificationPreference === prefKey);
          if (!pref) return;
          groupPref.defaultChannels.forEach((ch) => {
            total++;
            if (pref.channels.includes(ch)) onCount++;
          });
        });
        const newVal = onCount < total;

        setLocalState((prev) => {
          const next = { ...prev };
          targets.forEach((u) => {
            const user = next[u.userRecordId] ? { ...next[u.userRecordId] } : JSON.parse(JSON.stringify(u));
            const prefIdx = user.preferences.findIndex((p) => p.notificationPreference === prefKey);
            if (prefIdx === -1) return;
            const pref = user.preferences[prefIdx];
            const newChannels = newVal
              ? [...new Set([...pref.channels, ...groupPref.defaultChannels])]
              : pref.channels.filter((c) => !groupPref.defaultChannels.includes(c));
            const newPrefs = [...user.preferences];
            newPrefs[prefIdx] = { ...pref, channels: newChannels };
            next[u.userRecordId] = { ...user, preferences: newPrefs };
          });
          return next;
        });
      }

      setDirtyUserIds((prev) => new Set([...prev, ...targets.map((u) => u.userRecordId)]));
    },
    [targets, localState, activeGroupDef, isGeneralView],
  );

  // ─── Bulk group-enabled toggle across targets ────────────────────────────
  const handleGroupEnabledToggle = useCallback(() => {
    let onCount = 0;
    targets.forEach((u) => {
      if ((localState[u.userRecordId] || u).enabled) onCount++;
    });
    const newVal = onCount < targets.length;

    setLocalState((prev) => {
      const next = { ...prev };
      targets.forEach((u) => {
        const user = next[u.userRecordId] ? { ...next[u.userRecordId] } : JSON.parse(JSON.stringify(u));
        next[u.userRecordId] = { ...user, enabled: newVal };
      });
      return next;
    });
    setDirtyUserIds((prev) => new Set([...prev, ...targets.map((u) => u.userRecordId)]));
  }, [targets, localState]);

  // ─── Save ────────────────────────────────────────────────────────────────
  const totalDirtyCount = useMemo(
    () => new Set([...dirtyUserIds, ...pendingGeneralToggles.keys()]).size,
    [dirtyUserIds, pendingGeneralToggles],
  );

  const handleSave = async () => {
    if (totalDirtyCount === 0 || activeGroupId === null) return;
    const savedDirtyIds = [...dirtyUserIds];
    const savedGeneralToggles = [...pendingGeneralToggles.entries()];
    const savedGroupId = activeGroupId;
    const savingIds = new Set<string>([...savedDirtyIds, ...savedGeneralToggles.map(([id]) => id)]);
    setSavingUserIds((prev) => new Set([...prev, ...savingIds]));
    setIsSaving(true);
    try {
      const updates = savedDirtyIds.flatMap((userId) => {
        const user = localState[userId];
        if (!user || user.preferences.length === 0) return [];
        return [
          {
            recordId: userId,
            notificationPreferenceGroup: savedGroupId,
            enabled: user.enabled,
            preferences: user.preferences.map((p) => ({
              notificationPreference: p.notificationPreference,
              enabled: p.enabled,
              channels: p.channels,
            })),
          },
        ];
      });

      if (updates.length > 0) {
        await bulkSaveUserNotifications({ updates });
      }

      if (savedGeneralToggles.length > 0) {
        await Promise.all(
          savedGeneralToggles.map(([userId, enabled]) =>
            updateUserGroupNotification(userId, 0, { enabled }),
          ),
        );
      }

      setDirtyUserIds((prev) => {
        const next = new Set(prev);
        savedDirtyIds.forEach((id) => next.delete(id));
        return next;
      });
      setPendingGeneralToggles((prev) => {
        const next = new Map(prev);
        savedGeneralToggles.forEach(([id]) => next.delete(id));
        return next;
      });
      await queryClient.invalidateQueries({
        queryKey: ['get-all-users-notifications', activeDepartmentId, savedGroupId],
      });
    } catch {
      message.error(t('settings.team.notifications.bulk.update-error'));
    } finally {
      setSavingUserIds((prev) => {
        const next = new Set(prev);
        savingIds.forEach((id) => next.delete(id));
        return next;
      });
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (totalDirtyCount === 0 || activeGroupId === null) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      handleSave();
    }, 600);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localState, dirtyUserIds, pendingGeneralToggles, activeGroupId]);

  const isLoading = loadingGroups || loadingUsers;

  // Columns rendered for a preference — always at least one so the header
  // colSpan and the body cells stay in lockstep even when a preference has no
  // delivery channels (which would otherwise leave a header with no cells under it).
  const prefCols = (pref: { defaultChannels: NotificationChannelType[] }): (NotificationChannelType | null)[] =>
    isGeneralView ? [null] : pref.defaultChannels.length > 0 ? pref.defaultChannels : [null];

  // Measure the actual rendered height of the first header row so the
  // second header row's sticky top offset is always exact — regardless
  // of whether the preference-name text wraps to multiple lines.
  const headerRow1Ref = useRef<HTMLTableRowElement>(null);
  const [row1Height, setRow1Height] = useState(34);
  useLayoutEffect(() => {
    if (headerRow1Ref.current) {
      setRow1Height(headerRow1Ref.current.offsetHeight);
    }
  }, [activeGroupDef]);

  return (
    <div className={className}>
      {/* Header */}
      <div className="bnm-header">
        <div className="bnm-header__meta">
          <h2 className="bnm-title">{t('settings.team.notifications.bulk.title')}</h2>
          <p className="bnm-subtitle">{t('settings.team.notifications.bulk.subtitle')}</p>
        </div>
      </div>

      {/* Filters + Save */}
      <div className="bnm-filters">
        <Input
          placeholder={t('settings.team.notifications.search-placeholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          allowClear
          style={{ maxWidth: 260 }}
        />
        <Select
          mode="multiple"
          placeholder={t('GLOBAL.USER_CATEGORY_SHORT')}
          value={selectedUserTypes}
          onChange={setSelectedUserTypes}
          allowClear
          loading={loadingUserCategories}
          maxTagCount={0}
          maxTagPlaceholder={(omitted) => `${t('GLOBAL.USER_CATEGORY_SHORT')} (${omitted.length})`}
          style={{ width: 160 }}
          options={userCategories.map((c) => ({ value: c.id, label: c.name }))}
        />
        {hasFeature(features, FeatureSlug.SECTIONS) && (
          <Select
            mode="multiple"
            placeholder={t('GLOBAL.SECTIONS')}
            value={selectedSections}
            onChange={setSelectedSections}
            allowClear
            loading={loadingSections}
            maxTagCount={0}
            maxTagPlaceholder={(omitted) => `${t('GLOBAL.SECTIONS')} (${omitted.length})`}
            style={{ width: 160 }}
            options={sections.map((s) => ({ value: s.id, label: s.name }))}
          />
        )}

        <div className="bnm-filters__save">
          {(isAllView ? allStatus.saving || allStatus.dirty > 0 : isSaving || totalDirtyCount > 0) ? (
            <span className="bnm-save-status bnm-save-status--saving">
              <Spin size="small" />
              {t('settings.team.notifications.bulk.saving')}
            </span>
          ) : (
            <span className="bnm-save-status bnm-save-status--saved">
              <span className="bnm-save-status__check">✓</span>
              {t('settings.team.notifications.bulk.saved')}
            </span>
          )}
        </div>
      </div>

      {/* Group selector */}
      <Spin spinning={loadingGroups}>
        <div className="bnm-group-selector">
          {visibleGroups.map((g) => (
            <React.Fragment key={g.notificationPreferenceGroup}>
              <button
                className={`bnm-group-pill ${
                  activeGroupId === g.notificationPreferenceGroup ? 'bnm-group-pill--active' : ''
                }`}
                onClick={() => handleGroupChange(String(g.notificationPreferenceGroup))}
              >
                {g.notificationPreferenceGroup === 0
                  ? t('settings.team.notifications.bulk.type-of-notification')
                  : g.name}
              </button>
              {g.notificationPreferenceGroup === 0 && (
                <button
                  className={`bnm-group-pill ${isAllView ? 'bnm-group-pill--active' : ''}`}
                  onClick={() => handleGroupChange(String(ALL_GROUPS_ID))}
                >
                  {t('settings.team.notifications.bulk.all-notifications')}
                </button>
              )}
            </React.Fragment>
          ))}
        </div>
      </Spin>

      {/* Info banner */}
      <div className="bnm-info-banner">
        <FontAwesomeIcon icon={faInfoCircle} className="bnm-info-icon" />
        {t('settings.team.notifications.bulk.column-hint')}
      </div>

      {/* Matrix */}
      <div className="bnm-matrix-wrapper">
        {isAllView ? (
          <>
            <AllNotificationsMatrix
              visibleGroups={visibleGroups}
              searchQuery={searchQuery}
              selectedUserTypes={selectedUserTypes}
              selectedSections={selectedSections}
              onStatusChange={setAllStatus}
            />
            <div className="bnm-legend">
              <span>
                <Checkbox checked readOnly /> {t('settings.team.notifications.bulk.legend-enabled')}
              </span>
              <span>
                <Checkbox readOnly /> {t('settings.team.notifications.bulk.legend-disabled')}
              </span>
              <span>
                <span className="bnm-blocked bnm-blocked--sm">✕</span>{' '}
                {t('settings.team.notifications.bulk.legend-blocked')}
              </span>
              <span>
                <span className="bnm-unavailable">—</span> {t('settings.team.notifications.bulk.legend-unavailable')}
              </span>
            </div>
          </>
        ) : (
          <Spin spinning={isLoading}>
          {filteredUsers.length === 0 && !isLoading ? (
            <div className="bnm-empty">
              <p>{t('settings.team.notifications.bulk.no-users')}</p>
            </div>
          ) : (
            <div className="bnm-table-scroll" style={{ '--bnm-row1-h': `${row1Height}px` } as React.CSSProperties}>
              <table className="bnm-table">
                <thead>
                  {/* Row 1: preference names (+ channel icons when not General view) */}
                  <tr ref={headerRow1Ref}>
                    <th className="bnm-th-sticky bnm-th-check" rowSpan={isGeneralView ? 1 : 2}>
                      <Checkbox checked={allSelected} onChange={toggleAllUsers} />
                    </th>
                    <th className="bnm-th-sticky bnm-th-employee" rowSpan={isGeneralView ? 1 : 2}>
                      {t('GLOBAL.EMPLOYEE')}
                    </th>
                    {!isGeneralView && (
                      <th className="bnm-th-group bnm-th-general" rowSpan={2}>
                        <span className="bnm-col-label">{t('settings.team.notifications.bulk.general-enabled')}</span>
                      </th>
                    )}
                    <th
                      className={`bnm-th-group${isGeneralView ? ' bnm-th-group--first' : ''}`}
                      rowSpan={isGeneralView ? 1 : 2}
                    >
                      <button
                        className="bnm-col-btn"
                        onClick={handleGroupEnabledToggle}
                        title={t('settings.team.notifications.bulk.toggle-group-hint')}
                      >
                        {isGeneralView
                          ? t('settings.team.notifications.bulk.general-enabled')
                          : t('settings.team.notifications.bulk.group-enabled')}
                      </button>
                    </th>
                    {activeGroupDef?.preferences.map((pref) => (
                      <th
                        key={pref.notificationPreference}
                        colSpan={prefCols(pref).length}
                        className="bnm-th-pref"
                      >
                        <button
                          className="bnm-col-btn bnm-pref-btn"
                          onClick={() => handleRowToggle(pref.notificationPreference)}
                          title={t('settings.team.notifications.bulk.toggle-pref-hint')}
                        >
                          {pref.name}
                        </button>
                      </th>
                    ))}
                  </tr>
                  {/* Row 2: channel icons — hidden on General view (each preference IS the channel) */}
                  {!isGeneralView && (
                    <tr>
                      {activeGroupDef?.preferences.map((pref) => {
                        const cols = prefCols(pref);
                        return cols.map((channel, chIdx) => {
                          const isFirst = chIdx === 0;
                          const isLast = chIdx === cols.length - 1;
                          const className = `bnm-th-channel${isFirst ? ' bnm-col--first' : ''}${
                            isLast ? ' bnm-col--last' : ''
                          }`;
                          const key = `${pref.notificationPreference}-${chIdx}`;
                          if (channel === null) {
                            return <th key={key} className={className} />;
                          }
                          const { backgroundColor, translation } = channelsInfoByName(channel);
                          const faIcon = CHANNEL_ICONS[channel];
                          return (
                            <th key={key} className={className}>
                              <button
                                className="bnm-col-btn bnm-channel-btn"
                                onClick={() => handleColumnToggle(pref.notificationPreference, channel)}
                                title={translation || channel}
                                style={{ color: backgroundColor }}
                              >
                                {faIcon && <FontAwesomeIcon icon={faIcon} />}
                              </button>
                            </th>
                          );
                        });
                      })}
                    </tr>
                  )}
                </thead>
                <tbody>
                  {filteredUsers.map((serverUser) => {
                    const user = localState[serverUser.userRecordId] || serverUser;
                    const isDirty = dirtyUserIds.has(user.userRecordId);
                    const isSelected = selectedUserIds.has(user.userRecordId);
                    const isMuted = getRowMuted(user);
                    const isRowSaving = savingUserIds.has(user.userRecordId);

                    return (
                      <tr
                        key={user.userRecordId}
                        className={`bnm-row ${isSelected ? 'bnm-row--selected' : ''} ${
                          isDirty ? 'bnm-row--dirty' : ''
                        } ${isMuted ? 'bnm-row--muted' : ''} ${isRowSaving ? 'bnm-row--saving' : ''}`}
                      >
                        {/* Checkbox */}
                        <td className="bnm-td-sticky bnm-td-check">
                          <Checkbox checked={isSelected} onChange={() => toggleUser(user.userRecordId)} />
                        </td>
                        {/* Employee */}
                        <td className="bnm-td-sticky bnm-td-employee">
                          <div className="bnm-user">
                            <Avatar
                              size={32}
                              src={appUserMap.get(user.userRecordId)?.picture}
                              className={`bnm-avatar ${isMuted ? 'bnm-avatar--off' : ''}`}
                            >
                              {user.initials}
                            </Avatar>
                            <Link className="bnm-user-name" to={`/app/team/collaborators/${user.userRecordId}`}>
                              {user.fullName}
                            </Link>
                          </div>
                        </td>
                        {/* General group enabled (non-General views only) */}
                        {!isGeneralView && (
                          <td className="bnm-td-center bnm-td-general">
                            <Switch
                              size="small"
                              checked={user.generalNotificationGroupEnabled}
                              disabled={isRowSaving}
                              onChange={() =>
                                toggleGeneralEnabled(user.userRecordId, user.generalNotificationGroupEnabled)
                              }
                            />
                          </td>
                        )}
                        {/* Group / Master enabled toggle */}
                        <td className={`bnm-td-center${isGeneralView ? ' bnm-td-group--first' : ''}`}>
                          <Switch
                            size="small"
                            checked={user.enabled}
                            disabled={isRowSaving || (!isGeneralView && !user.generalNotificationGroupEnabled)}
                            onChange={() => toggleGroupEnabled(user.userRecordId, user.enabled)}
                          />
                        </td>
                        {/* Notification × channel cells */}
                        {activeGroupDef?.preferences.map((pref) => {
                          const userPref = user.preferences.find(
                            (p) => p.notificationPreference === pref.notificationPreference,
                          );
                          const cols = prefCols(pref);

                          return cols.map((channel, chIdx) => {
                            const isFirst = chIdx === 0;
                            const isLast = chIdx === cols.length - 1;
                            const colClass = `bnm-td-center${isFirst ? ' bnm-col--first' : ''}${
                              isLast ? ' bnm-col--last' : ''
                            }`;
                            const cellKey = `${pref.notificationPreference}-${chIdx}`;

                            if (!userPref || (!isGeneralView && channel === null)) {
                              return (
                                <td key={cellKey} className={colClass}>
                                  <span className="bnm-unavailable">—</span>
                                </td>
                              );
                            }

                            // In General view, each preference IS the channel — bind to
                            // `enabled` so the cell state matches what the backend reads
                            // for availableChannels. In all other views, bind to channels.
                            if (isGeneralView) {
                              return (
                                <td key={cellKey} className={colClass}>
                                  <Checkbox
                                    checked={userPref.enabled ?? false}
                                    disabled={isRowSaving}
                                    onChange={() =>
                                      toggleGeneralPref(
                                        user.userRecordId,
                                        pref.notificationPreference,
                                        userPref.enabled ?? false,
                                      )
                                    }
                                  />
                                </td>
                              );
                            }

                            const ch = channel as NotificationChannelType;
                            const isBlocked = getCellBlocked(user, ch);
                            const isOn = userPref.channels.includes(ch);
                            const blockedTitle = !user.generalNotificationGroupEnabled
                              ? t('settings.team.notifications.general-group-disabled')
                              : !user.availableChannels.includes(ch)
                              ? t('settings.team.notifications.bulk.channel-disabled-in-general')
                              : t('settings.team.notifications.bulk.group-disabled');

                            return (
                              <td key={cellKey} className={colClass}>
                                {isBlocked ? (
                                  <div className="bnm-blocked" title={blockedTitle}>
                                    ✕
                                  </div>
                                ) : (
                                  <Checkbox
                                    checked={isOn}
                                    disabled={isRowSaving}
                                    onChange={() => toggleCell(user.userRecordId, pref.notificationPreference, ch, isOn)}
                                  />
                                )}
                              </td>
                            );
                          });
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Legend */}
          {filteredUsers.length > 0 && (
            <div className="bnm-legend">
              <span>
                <Checkbox checked readOnly /> {t('settings.team.notifications.bulk.legend-enabled')}
              </span>
              <span>
                <Checkbox readOnly /> {t('settings.team.notifications.bulk.legend-disabled')}
              </span>
              <span>
                <span className="bnm-blocked bnm-blocked--sm">✕</span>{' '}
                {t('settings.team.notifications.bulk.legend-blocked')}
              </span>
              <span>
                <span className="bnm-unavailable">—</span> {t('settings.team.notifications.bulk.legend-unavailable')}
              </span>
            </div>
          )}
          </Spin>
        )}
      </div>
    </div>
  );
};

const BulkNotificationManagerStyled = styled(BulkNotificationManager)`
  /* ── Header ─────────────────────────────────────────────────────── */
  .bnm-header {
    margin-bottom: 16px;
  }

  .bnm-header__meta {
    /* title + subtitle only — no breadcrumb, no border */
  }

  .bnm-title {
    font-size: 22px;
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 4px;
    line-height: 1.2;
  }

  .bnm-subtitle {
    font-size: 13px;
    color: ${colors.grey};
    margin: 0;
    line-height: 1.5;
  }

  /* ── Filters ─────────────────────────────────────────────────────── */
  .bnm-filters {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
    flex-wrap: wrap;
    background: white;
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 10px 14px;

    .ant-select {
      font-size: 13px;
    }

    .ant-input-affix-wrapper {
      border-radius: 6px;
    }
  }

  .bnm-filters__save {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    padding-left: 12px;
    border-left: 1px solid ${colors.greyLight};
  }


  .bnm-unsaved-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 500;
    color: ${colors.grey};
    background: ${colors.blueExtraLight};
    border: 1px solid ${colors.blueLight};
    border-radius: 20px;
    padding: 3px 10px 3px 8px;
    white-space: nowrap;
  }

  .bnm-unsaved-badge__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: ${colors.orange};
    flex-shrink: 0;
    animation: bnm-pulse 2s ease-in-out infinite;
  }

  .bnm-save-btn--active.ant-btn-primary {
    box-shadow: 0 2px 8px rgba(0, 166, 81, 0.35);
  }

  .bnm-save-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }

  .bnm-save-status--saving {
    color: ${colors.grey};
  }

  .bnm-save-status--saved {
    color: ${colors.green};
  }

  .bnm-save-status__check {
    font-weight: 700;
  }

  @keyframes bnm-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: 0.55; transform: scale(0.85); }
  }

  /* ── Info banner ─────────────────────────────────────────────────── */
  .bnm-info-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #f0f7ff;
    border: 1px solid #c8dff8;
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 12px;
    color: #2f6db5;
    margin-bottom: 12px;
  }

  .bnm-info-icon {
    flex-shrink: 0;
    opacity: 0.75;
  }

  /* ── Group selector ──────────────────────────────────────────────── */
  .bnm-group-selector {
    display: flex;
    flex-wrap: nowrap;
    gap: 6px;
    margin-bottom: 12px;
    overflow-x: auto;
    padding-bottom: 4px;

    /* hide scrollbar but keep functionality */
    scrollbar-width: thin;
    scrollbar-color: ${colors.greyLight} transparent;
    &::-webkit-scrollbar { height: 4px; }
    &::-webkit-scrollbar-track { background: transparent; }
    &::-webkit-scrollbar-thumb { background: ${colors.greyLight}; border-radius: 2px; }
  }

  .bnm-group-pill {
    background: white;
    border: 1.5px solid ${colors.greyLight};
    border-radius: 20px;
    padding: 5px 14px;
    font-size: 12px;
    font-weight: 500;
    color: ${colors.grey};
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;

    &:hover {
      border-color: ${colors.green};
      color: ${colors.green};
      background: ${colors.greenExtraLight};
    }

    &.bnm-group-pill--active {
      background: ${colors.green};
      border-color: ${colors.green};
      color: white;
      font-weight: 600;
    }
  }

  /* ── Matrix wrapper ──────────────────────────────────────────────── */
  .bnm-matrix-wrapper {
    background: white;
    border-radius: 10px;
    border: 1px solid #e8e8e8;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    overflow: hidden;
  }

  .bnm-table-scroll {
    overflow-x: auto;
    overflow-y: auto;
    max-height: 60vh;
  }

  /* ── Table ───────────────────────────────────────────────────────── */
  .bnm-table {
    width: 100%;
    /*
     * border-separate (with spacing 0) is required for position:sticky to
     * work without gaps. With border-collapse, borders belong to the <tr>
     * which isn't sticky — only the <th>/<td> cells are — so the border
     * stays behind while the cell scrolls away, creating a visible seam.
     */
    border-collapse: separate;
    border-spacing: 0;
    font-size: 12px;
    white-space: nowrap;
  }

  /* Header rows — backgrounds only; borders are on the cells below */
  .bnm-table thead tr:first-child {
    background: ${colors.blueExtraLight};
  }

  .bnm-table thead tr:last-child {
    background: #f7f9fc;
  }


  .bnm-table th {
    padding: 5px 10px;
    font-weight: 600;
    color: ${colors.blue};
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .bnm-table td {
    padding: 7px 10px;
    border-bottom: 1px solid #f2f4f8;
  }

  .bnm-table tbody tr:last-child td {
    border-bottom: none;
  }

  /*
   * Sticky header rows — relative to .bnm-table-scroll (the scroll
   * container), so no ancestor overflow issues.
   *
   * Row 2's top offset comes from --bnm-row1-h, which is measured via
   * useLayoutEffect after every render so it is always exact regardless
   * of whether preference-name text wraps to multiple lines.
   *
   * Z-index stack:
   *   6  left-sticky cells in row 1  (horizontal + vertical sticky)
   *   5  left-sticky cells in row 2  (horizontal + vertical sticky)
   *   4  normal row-1 header cells   (vertical sticky only)
   *   3  normal row-2 header cells   (vertical sticky only)
   *   2  body left-sticky cells      (horizontal sticky only)
   */
  .bnm-table thead tr:first-child th {
    position: sticky;
    top: 0;
    z-index: 4;
    background: ${colors.blueExtraLight};
    border-bottom: 1px solid #d8e2ef;
  }

  .bnm-table thead tr:last-child th {
    position: sticky;
    top: var(--bnm-row1-h, 34px);
    z-index: 3;
    background: #f7f9fc;
    border-bottom: 2px solid #d8e2ef;
  }

  /* Left-sticky header cells must sit above all other header cells */
  .bnm-table thead tr:first-child .bnm-th-sticky { z-index: 6; }
  .bnm-table thead tr:last-child  .bnm-th-sticky { z-index: 5; }

  /* When there is only one header row (General group — no channel sub-row),
     :first-child and :last-child both match the same <tr> and :last-child
     would incorrectly set top: var(--bnm-row1-h) and the channel-row bg.
     This override (same specificity, later in source) resets it. */
  .bnm-table thead tr:only-child th {
    top: 0;
    z-index: 4;
    background: ${colors.blueExtraLight};
    border-bottom: 2px solid #d8e2ef;
  }
  .bnm-table thead tr:only-child .bnm-th-sticky { z-index: 6; }

  /* ── Sticky columns (horizontal axis) ───────────────────────────── */
  .bnm-th-sticky,
  .bnm-td-sticky {
    position: sticky;
    z-index: 2;
  }

  .bnm-th-sticky {
    background: ${colors.blueExtraLight};
  }

  /* Second header row stickies keep their row background */
  .bnm-table thead tr:last-child .bnm-th-sticky {
    background: #f7f9fc;
  }

  .bnm-th-check,
  .bnm-td-check {
    left: 0;
    /*
     * Lock to exactly 44 px on all three axes so the table-layout
     * algorithm cannot stretch or shrink this column. The employee
     * cell uses left:44px as its sticky offset — if the checkbox
     * column renders at any other width the sticky snap creates a gap.
     */
    width: 44px;
    min-width: 44px;
    max-width: 44px;
    padding-left: 0;
    padding-right: 0;
    text-align: center;
    overflow: hidden;
  }

  .bnm-td-check {
    background: white;
  }

  .bnm-th-employee,
  .bnm-td-employee {
    left: 44px;
    min-width: 190px;
    max-width: 230px;
  }

  .bnm-td-employee {
    background: white;
  }

  /* Keep selected rows' sticky cells tinted */
  .bnm-row--selected .bnm-td-check,
  .bnm-row--selected .bnm-td-employee {
    background: ${colors.greenExtraLight} !important;
  }

  /* ── Column headers ──────────────────────────────────────────────── */
  .bnm-th-group {
    min-width: 80px;
    text-align: center;
  }

  /* In General view the group column is the first non-sticky column —
     give it a left border to match the visual rhythm of other views */
  .bnm-th-group--first,
  .bnm-td-group--first {
    border-left: 1px solid #d8e2ef;
  }

  /* General column — slightly narrower, bordered on both sides to visually
     separate it from the sticky name column and the first preference group */
  .bnm-th-general,
  .bnm-td-general {
    min-width: 72px;
    border-left: 1px solid #d8e2ef;
    border-right: 1px solid #d8e2ef;
  }

  .bnm-th-pref {
    text-align: center;
    border-left: 1px solid #d8e2ef;
    padding: 4px 10px;
  }

  .bnm-th-channel {
    text-align: center;
    padding: 3px 4px;
    min-width: 44px;
  }

  .bnm-td-center {
    text-align: center;
    vertical-align: middle;
  }

  /* Non-clickable header label (read-only for restricted roles) */
  .bnm-col-label {
    display: inline-block;
    font-size: 11px;
    font-weight: 600;
    color: ${colors.blue};
    padding: 2px 6px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  /* Clickable header buttons */
  .bnm-col-btn {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    color: ${colors.blue};
    padding: 2px 6px;
    border-radius: 6px;
    transition: background 0.15s, color 0.15s;
    white-space: normal;
    max-width: 120px;
    line-height: 1.35;
    text-transform: uppercase;
    letter-spacing: 0.03em;

    &:hover {
      background: ${colors.greenLight};
      color: ${colors.green};
    }
  }

  .bnm-pref-btn {
    display: block;
    margin: 0 auto;
    text-align: center;
  }

  .bnm-channel-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 6px;
    margin: 0 auto;
    font-size: 12px;
    transition: background 0.15s;

    &:hover {
      background: ${colors.greenLight};
      color: ${colors.green};
    }
  }

  /* ── Body rows ───────────────────────────────────────────────────── */
  .bnm-row:hover td {
    background: #f9fbfe;
  }

  .bnm-row--selected td {
    background: ${colors.greenExtraLight} !important;
  }

  .bnm-row--muted {
    opacity: 0.45;
  }

  .bnm-row--saving td {
    cursor: progress;
  }

  /* ── Employee cell ───────────────────────────────────────────────── */
  .bnm-user {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .bnm-avatar.ant-avatar {
    flex-shrink: 0;
    background: #222;
    color: white;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.02em;
    transition: opacity 0.15s;

    &.bnm-avatar--off {
      opacity: 0.35;
    }
  }

  .bnm-user-name {
    font-size: 13px;
    font-weight: 500;
    color: ${colors.blue};
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 140px;
    text-decoration: none;
    &:hover {
      text-decoration: underline;
      color: ${colors.blue};
    }
  }

  /*
   * Notification column group borders.
   * Only a left-border on the first cell of each group marks the separator.
   * Using both left+right with border-separate would stack them to 2 px
   * between adjacent groups while outer edges remain 1 px — inconsistent.
   */
  .bnm-col--first {
    border-left: 1px solid #d8e2ef;
  }

  /* ── Cell states ─────────────────────────────────────────────────── */
  .bnm-unavailable {
    color: #d0d5dd;
    font-size: 14px;
    line-height: 1;
  }

  .bnm-blocked {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    background: ${colors.greyLight};
    border-radius: 4px;
    color: #b0b8c4;
    font-size: 9px;
    cursor: not-allowed;
  }

  /* ── Empty state ─────────────────────────────────────────────────── */
  .bnm-empty {
    padding: 60px 40px;
    text-align: center;
    color: ${colors.grey};
    font-size: 14px;
  }

  /* ── Legend ──────────────────────────────────────────────────────── */
  .bnm-legend {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 10px 16px;
    border-top: 1px solid #f0f0f0;
    background: #fafbfc;
    font-size: 11px;
    color: ${colors.grey};
    flex-wrap: wrap;

    span {
      display: flex;
      align-items: center;
      gap: 6px;
    }
  }

  /* ── All-notifications combined grid ─────────────────────────────── */
  .bnm-th-supergroup {
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    color: ${colors.blue};
    background: ${colors.blueExtraLight};
    padding: 6px 10px;
    text-transform: none;
    letter-spacing: 0;
  }

  .bnm-group-start {
    border-left: 2px solid #c2d4ea !important;
  }

  .bnm-all-table thead tr.bnm-hr-a th {
    position: sticky;
    top: 0;
    z-index: 4;
    background: ${colors.blueExtraLight};
    border-bottom: 1px solid #d8e2ef;
  }

  .bnm-all-table thead tr.bnm-hr-b th {
    position: sticky;
    top: var(--bnm-hr-a-h, 30px);
    z-index: 3;
    background: #eef3fa;
    border-bottom: 1px solid #d8e2ef;
  }

  .bnm-all-table thead tr.bnm-hr-c th {
    position: sticky;
    top: calc(var(--bnm-hr-a-h, 30px) + var(--bnm-hr-b-h, 30px));
    z-index: 3;
    background: #f7f9fc;
    border-bottom: 2px solid #d8e2ef;
  }

  .bnm-all-table thead tr.bnm-hr-a .bnm-th-sticky {
    z-index: 6;
  }
`;

export default BulkNotificationManagerStyled;
