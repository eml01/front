import React, { FC, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Checkbox, Spin, Switch, message } from 'antd';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faBell, faCommentDots, faMobileScreen } from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { getUsersNotifications, bulkSaveUserNotifications } from '../api';
import { NotificationChannelType, V4Notifications, V4UserNotifications } from '../types';
import { channelsInfoByName } from '../utils';
import { useAppState } from '@/hooks/use-app-state';

const CHANNEL_ICONS: Record<string, IconDefinition> = {
  mail: faEnvelope,
  push: faMobileScreen,
  database: faBell,
  sms: faCommentDots,
};

type Props = {
  visibleGroups: V4Notifications[];
  searchQuery: string;
  selectedUserTypes: string[];
  selectedSections: string[];
  onStatusChange?: (status: { saving: boolean; dirty: number }) => void;
};

const dkey = (gid: number, userId: string) => `${gid}::${userId}`;
const parseKey = (key: string): [number, string] => {
  const idx = key.indexOf('::');
  return [Number(key.slice(0, idx)), key.slice(idx + 2)];
};

const AllNotificationsMatrix: FC<Props> = ({
  visibleGroups,
  searchQuery,
  selectedUserTypes,
  selectedSections,
  onStatusChange,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { users: appUsers, activeDepartmentId } = useAppState();

  const appUserMap = useMemo(() => new Map(appUsers.map((u) => [u.recordId, u])), [appUsers]);

  const groupIds = useMemo(() => visibleGroups.map((g) => g.notificationPreferenceGroup), [visibleGroups]);

  const results = useQueries({
    queries: groupIds.map((gid) => ({
      queryKey: ['get-all-users-notifications', activeDepartmentId, gid],
      queryFn: async () => (await getUsersNotifications(gid)).data,
      enabled: activeDepartmentId != null,
    })),
  });

  const isLoading = results.some((r) => r.isLoading);
  const dataVersion = results.map((r) => r.dataUpdatedAt ?? 0).join(',');

  const { serverByGroup, rowUsers } = useMemo(() => {
    const byGroup: Record<number, Record<string, V4UserNotifications>> = {};
    groupIds.forEach((gid, i) => {
      const data = (results[i]?.data as V4UserNotifications[] | undefined) || [];
      byGroup[gid] = {};
      data.forEach((u) => {
        byGroup[gid][u.userRecordId] = u;
      });
    });
    let rows: V4UserNotifications[] = [];
    for (const gid of groupIds) {
      const m = byGroup[gid];
      if (m && Object.keys(m).length) {
        rows = Object.values(m);
        break;
      }
    }
    return { serverByGroup: byGroup, rowUsers: rows };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion]);

  const [localState, setLocalState] = useState<Record<number, Record<string, V4UserNotifications>>>({});
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [savingUserIds, setSavingUserIds] = useState<Set<string>>(new Set());

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const dirtyKeysRef = useRef(dirtyKeys);
  dirtyKeysRef.current = dirtyKeys;

  useEffect(() => {
    setLocalState((prev) => {
      const next = { ...prev };
      groupIds.forEach((gid) => {
        const serverMap = serverByGroup[gid] || {};
        const gs = { ...(next[gid] || {}) };
        Object.values(serverMap).forEach((u) => {
          if (!dirtyKeysRef.current.has(dkey(gid, u.userRecordId))) {
            gs[u.userRecordId] = JSON.parse(JSON.stringify(u));
          }
        });
        next[gid] = gs;
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion]);

  const getUser = (gid: number, userId: string): V4UserNotifications | undefined =>
    localState[gid]?.[userId] || serverByGroup[gid]?.[userId];

  const groupDefById = useMemo(
    () => new Map(visibleGroups.map((g) => [g.notificationPreferenceGroup, g])),
    [visibleGroups],
  );

  // Group 0's master toggle IS the General-group enabled flag, so derive it
  // from group 0's (optimistic) state — used to block channels in other groups.
  const getGeneralEnabled = (userId: string): boolean => {
    const g0 = getUser(0, userId);
    if (g0) return g0.enabled;
    for (const gid of groupIds) {
      const r = serverByGroup[gid]?.[userId];
      if (r) return r.generalNotificationGroupEnabled;
    }
    return false;
  };

  const filteredUsers = useMemo(() => {
    return rowUsers.filter((u) => {
      if (searchQuery && !u.fullName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      const appUser = appUserMap.get(u.userRecordId);
      if (!appUser) return true;
      if (selectedUserTypes.length > 0 && !selectedUserTypes.includes(appUser.category?.id || '')) return false;
      if (selectedSections.length > 0) {
        if (!appUser.sections || appUser.sections.length === 0) return false;
        if (!selectedSections.some((s) => appUser.sections?.includes(s))) return false;
      }
      return true;
    });
  }, [rowUsers, searchQuery, selectedUserTypes, selectedSections, appUserMap]);

  const totalDirtyCount = dirtyKeys.size;

  // ─── Selection ──────────────────────────────────────────────────────────
  const allSelected = filteredUsers.length > 0 && filteredUsers.every((u) => selectedUserIds.has(u.userRecordId));
  const toggleUser = (userId: string) =>
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      next.has(userId) ? next.delete(userId) : next.add(userId);
      return next;
    });
  const toggleAllUsers = () =>
    setSelectedUserIds(allSelected ? new Set() : new Set(filteredUsers.map((u) => u.userRecordId)));

  const targets = useMemo(() => {
    const base =
      selectedUserIds.size > 0 ? filteredUsers.filter((u) => selectedUserIds.has(u.userRecordId)) : filteredUsers;
    return base.filter((u) => !savingUserIds.has(u.userRecordId));
  }, [filteredUsers, selectedUserIds, savingUserIds]);

  // ─── Mutators ─────────────────────────────────────────────────────────────
  const markDirty = (gid: number, userId: string) =>
    setDirtyKeys((prev) => new Set(prev).add(dkey(gid, userId)));
  const markDirtyMany = (gid: number, users: V4UserNotifications[]) =>
    setDirtyKeys((prev) => {
      const next = new Set(prev);
      users.forEach((u) => next.add(dkey(gid, u.userRecordId)));
      return next;
    });

  const writeGroup = (
    gid: number,
    userId: string,
    update: (user: V4UserNotifications) => V4UserNotifications,
  ) => {
    setLocalState((prev) => {
      const gs = { ...(prev[gid] || {}) };
      const cur = gs[userId] || serverByGroup[gid]?.[userId];
      if (!cur) return prev;
      gs[userId] = update(cur);
      return { ...prev, [gid]: gs };
    });
  };

  const toggleCell = (gid: number, userId: string, prefKey: string, channel: NotificationChannelType, isOn: boolean) => {
    writeGroup(gid, userId, (cur) => {
      const idx = cur.preferences.findIndex((p) => p.notificationPreference === prefKey);
      if (idx === -1) return cur;
      const pref = cur.preferences[idx];
      const channels = isOn ? pref.channels.filter((c) => c !== channel) : [...pref.channels, channel];
      const prefs = [...cur.preferences];
      prefs[idx] = { ...pref, channels };
      return { ...cur, preferences: prefs };
    });
    markDirty(gid, userId);
  };

  const toggleGeneralPref = (gid: number, userId: string, prefKey: string, currentEnabled: boolean) => {
    const newEnabled = !currentEnabled;
    const defaultChs = (groupDefById.get(gid)?.preferences.find((p) => p.notificationPreference === prefKey)
      ?.defaultChannels ?? []) as NotificationChannelType[];
    writeGroup(gid, userId, (cur) => {
      const idx = cur.preferences.findIndex((p) => p.notificationPreference === prefKey);
      if (idx === -1) return cur;
      const pref = cur.preferences[idx];
      const prefs = [...cur.preferences];
      prefs[idx] = { ...pref, enabled: newEnabled, channels: newEnabled ? defaultChs : [] };
      return { ...cur, preferences: prefs };
    });
    markDirty(gid, userId);
  };

  const toggleGroupEnabled = (gid: number, userId: string, isOn: boolean) => {
    writeGroup(gid, userId, (cur) => ({ ...cur, enabled: !isOn }));
    markDirty(gid, userId);
  };

  // ─── Bulk header actions ──────────────────────────────────────────────────
  const handleGroupEnabledToggle = (gid: number) => {
    const on = targets.filter((u) => getUser(gid, u.userRecordId)?.enabled).length;
    const newVal = on < targets.length;
    setLocalState((prev) => {
      const gs = { ...(prev[gid] || {}) };
      targets.forEach((u) => {
        const cur = gs[u.userRecordId] || serverByGroup[gid]?.[u.userRecordId];
        if (cur) gs[u.userRecordId] = { ...cur, enabled: newVal };
      });
      return { ...prev, [gid]: gs };
    });
    markDirtyMany(gid, targets);
  };

  const handleColumnToggle = (gid: number, prefKey: string, channel: NotificationChannelType) => {
    let on = 0;
    let eligible = 0;
    targets.forEach((u) => {
      const pref = getUser(gid, u.userRecordId)?.preferences.find((p) => p.notificationPreference === prefKey);
      if (!pref) return;
      eligible++;
      if (pref.channels.includes(channel)) on++;
    });
    const newVal = eligible === 0 || on < eligible;
    setLocalState((prev) => {
      const gs = { ...(prev[gid] || {}) };
      targets.forEach((u) => {
        const cur = gs[u.userRecordId] || serverByGroup[gid]?.[u.userRecordId];
        if (!cur) return;
        const idx = cur.preferences.findIndex((p) => p.notificationPreference === prefKey);
        if (idx === -1) return;
        const pref = cur.preferences[idx];
        const channels = newVal
          ? [...new Set([...pref.channels, channel])]
          : pref.channels.filter((c) => c !== channel);
        const prefs = [...cur.preferences];
        prefs[idx] = { ...pref, channels };
        gs[u.userRecordId] = { ...cur, preferences: prefs };
      });
      return { ...prev, [gid]: gs };
    });
    markDirtyMany(gid, targets);
  };

  const handleRowToggle = (gid: number, prefKey: string) => {
    const groupPref = groupDefById.get(gid)?.preferences.find((p) => p.notificationPreference === prefKey);
    if (!groupPref) return;
    if (gid === 0) {
      const on = targets.filter(
        (u) => getUser(0, u.userRecordId)?.preferences.find((p) => p.notificationPreference === prefKey)?.enabled,
      ).length;
      const newVal = on < targets.length;
      setLocalState((prev) => {
        const gs = { ...(prev[0] || {}) };
        targets.forEach((u) => {
          const cur = gs[u.userRecordId] || serverByGroup[0]?.[u.userRecordId];
          if (!cur) return;
          const idx = cur.preferences.findIndex((p) => p.notificationPreference === prefKey);
          if (idx === -1) return;
          const pref = cur.preferences[idx];
          const prefs = [...cur.preferences];
          prefs[idx] = { ...pref, enabled: newVal, channels: newVal ? groupPref.defaultChannels : [] };
          gs[u.userRecordId] = { ...cur, preferences: prefs };
        });
        return { ...prev, [0]: gs };
      });
    } else {
      let on = 0;
      let total = 0;
      targets.forEach((u) => {
        const pref = getUser(gid, u.userRecordId)?.preferences.find((p) => p.notificationPreference === prefKey);
        if (!pref) return;
        groupPref.defaultChannels.forEach((ch) => {
          total++;
          if (pref.channels.includes(ch)) on++;
        });
      });
      const newVal = on < total;
      setLocalState((prev) => {
        const gs = { ...(prev[gid] || {}) };
        targets.forEach((u) => {
          const cur = gs[u.userRecordId] || serverByGroup[gid]?.[u.userRecordId];
          if (!cur) return;
          const idx = cur.preferences.findIndex((p) => p.notificationPreference === prefKey);
          if (idx === -1) return;
          const pref = cur.preferences[idx];
          const channels = newVal
            ? [...new Set([...pref.channels, ...groupPref.defaultChannels])]
            : pref.channels.filter((c) => !groupPref.defaultChannels.includes(c));
          const prefs = [...cur.preferences];
          prefs[idx] = { ...pref, channels };
          gs[u.userRecordId] = { ...cur, preferences: prefs };
        });
        return { ...prev, [gid]: gs };
      });
    }
    markDirtyMany(gid, targets);
  };

  // ─── Save ───────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (totalDirtyCount === 0) return;
    const savedKeys = [...dirtyKeys];
    const savingUsers = new Set<string>(savedKeys.map((k) => parseKey(k)[1]));
    setSavingUserIds((prev) => new Set([...prev, ...savingUsers]));
    setIsSaving(true);
    try {
      const updates = savedKeys.flatMap((key) => {
        const [gid, userId] = parseKey(key);
        const user = localState[gid]?.[userId];
        if (!user || user.preferences.length === 0) return [];
        return [
          {
            recordId: userId,
            notificationPreferenceGroup: gid,
            enabled: user.enabled,
            preferences: user.preferences.map((p) => ({
              notificationPreference: p.notificationPreference,
              enabled: p.enabled,
              channels: p.channels,
            })),
          },
        ];
      });
      if (updates.length > 0) await bulkSaveUserNotifications({ updates });
      if (mountedRef.current) {
        setDirtyKeys((prev) => {
          const next = new Set(prev);
          savedKeys.forEach((k) => next.delete(k));
          return next;
        });
      }
      // Only refetch the groups that actually changed. Group 0 (General) drives
      // every group's `availableChannels`, so a change there refreshes all groups;
      // any other change only needs its own group refetched.
      const changedGroups = new Set<number>(savedKeys.map((k) => parseKey(k)[0]));
      const groupsToRefresh = changedGroups.has(0) ? groupIds : [...changedGroups];
      await Promise.all(
        groupsToRefresh.map((gid) =>
          queryClient.invalidateQueries({ queryKey: ['get-all-users-notifications', activeDepartmentId, gid] }),
        ),
      );
    } catch {
      if (mountedRef.current) message.error(t('settings.team.notifications.bulk.update-error'));
    } finally {
      if (mountedRef.current) {
        setSavingUserIds((prev) => {
          const next = new Set(prev);
          savingUsers.forEach((u) => next.delete(u));
          return next;
        });
        setIsSaving(false);
      }
    }
  };

  useEffect(() => {
    if (totalDirtyCount === 0) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      handleSave();
    }, 600);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localState, dirtyKeys]);

  const flushRef = useRef<() => void>(() => {});
  flushRef.current = () => {
    if (totalDirtyCount > 0) handleSave();
  };
  useEffect(() => {
    return () => {
      flushRef.current?.();
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    onStatusChange?.({ saving: isSaving, dirty: totalDirtyCount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSaving, totalDirtyCount]);

  // ─── Sticky header measurement ────────────────────────────────────────────
  const hrARef = useRef<HTMLTableRowElement>(null);
  const hrBRef = useRef<HTMLTableRowElement>(null);
  const [hrAH, setHrAH] = useState(30);
  const [hrBH, setHrBH] = useState(30);
  useLayoutEffect(() => {
    if (hrARef.current) setHrAH(hrARef.current.offsetHeight);
    if (hrBRef.current) setHrBH(hrBRef.current.offsetHeight);
  }, [visibleGroups, filteredUsers.length]);

  // Columns rendered for a preference. Always at least one so the header
  // colSpan, channel-row cells, and body cells stay in lockstep — a preference
  // with no delivery channels still gets a single (non-toggle) column instead
  // of producing a colSpan that no body cell fills.
  const prefCols = (g: V4Notifications, pref: V4Notifications['preferences'][number]): (NotificationChannelType | null)[] => {
    if (g.notificationPreferenceGroup === 0) return [null];
    return pref.defaultChannels.length > 0 ? pref.defaultChannels : [null];
  };

  const groupColCount = (g: V4Notifications) =>
    1 + g.preferences.reduce((s, p) => s + prefCols(g, p).length, 0);

  const groupLabel = (g: V4Notifications) =>
    g.notificationPreferenceGroup === 0 ? t('settings.team.notifications.bulk.type-of-notification') : g.name;

  if (!isLoading && filteredUsers.length === 0) {
    return (
      <div className="bnm-empty">
        <p>{t('settings.team.notifications.bulk.no-users')}</p>
      </div>
    );
  }

  return (
    <Spin spinning={isLoading}>
      <div
        className="bnm-table-scroll"
        style={{ '--bnm-hr-a-h': `${hrAH}px`, '--bnm-hr-b-h': `${hrBH}px` } as React.CSSProperties}
      >
        <table className="bnm-table bnm-all-table">
          <thead>
            {/* Row A — group names */}
            <tr ref={hrARef} className="bnm-hr-a">
              <th className="bnm-th-sticky bnm-th-check" rowSpan={3}>
                <Checkbox checked={allSelected} onChange={toggleAllUsers} />
              </th>
              <th className="bnm-th-sticky bnm-th-employee" rowSpan={3}>
                {t('GLOBAL.EMPLOYEE')}
              </th>
              {visibleGroups.map((g) => (
                <th
                  key={g.notificationPreferenceGroup}
                  className="bnm-th-supergroup bnm-group-start"
                  colSpan={groupColCount(g)}
                >
                  {groupLabel(g)}
                </th>
              ))}
            </tr>
            {/* Row B — column labels */}
            <tr ref={hrBRef} className="bnm-hr-b">
              {visibleGroups.map((g) => {
                const isGeneral = g.notificationPreferenceGroup === 0;
                return (
                  <React.Fragment key={g.notificationPreferenceGroup}>
                    <th className="bnm-th-group bnm-group-start" rowSpan={2}>
                      <button
                        className="bnm-col-btn"
                        onClick={() => handleGroupEnabledToggle(g.notificationPreferenceGroup)}
                        title={t('settings.team.notifications.bulk.toggle-group-hint')}
                      >
                        {isGeneral
                          ? t('settings.team.notifications.bulk.master-enabled')
                          : t('settings.team.notifications.bulk.group-enabled')}
                      </button>
                    </th>
                    {g.preferences.map((pref) => (
                      <th
                        key={pref.notificationPreference}
                        colSpan={prefCols(g, pref).length}
                        className="bnm-th-pref"
                        rowSpan={isGeneral ? 2 : 1}
                      >
                        <button
                          className="bnm-col-btn bnm-pref-btn"
                          onClick={() => handleRowToggle(g.notificationPreferenceGroup, pref.notificationPreference)}
                          title={t('settings.team.notifications.bulk.toggle-pref-hint')}
                        >
                          {pref.name}
                        </button>
                      </th>
                    ))}
                  </React.Fragment>
                );
              })}
            </tr>
            {/* Row C — channel icons (non-general groups only) */}
            <tr className="bnm-hr-c">
              {visibleGroups.map((g) => {
                if (g.notificationPreferenceGroup === 0) return null;
                return g.preferences.map((pref) =>
                  prefCols(g, pref).map((channel, chIdx) => {
                    const key = `${g.notificationPreferenceGroup}-${pref.notificationPreference}-${chIdx}`;
                    const colClass = `bnm-th-channel${chIdx === 0 ? ' bnm-col--first' : ''}`;
                    if (channel === null) {
                      return <th key={key} className={colClass} />;
                    }
                    const { backgroundColor, translation } = channelsInfoByName(channel);
                    const faIcon = CHANNEL_ICONS[channel];
                    return (
                      <th key={key} className={colClass}>
                        <button
                          className="bnm-col-btn bnm-channel-btn"
                          onClick={() =>
                            handleColumnToggle(g.notificationPreferenceGroup, pref.notificationPreference, channel)
                          }
                          title={translation || channel}
                          style={{ color: backgroundColor }}
                        >
                          {faIcon && <FontAwesomeIcon icon={faIcon} />}
                        </button>
                      </th>
                    );
                  }),
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((rowUser) => {
              const userId = rowUser.userRecordId;
              const isSelected = selectedUserIds.has(userId);
              const isRowSaving = savingUserIds.has(userId);
              const generalEnabled = getGeneralEnabled(userId);

              return (
                <tr
                  key={userId}
                  className={`bnm-row ${isSelected ? 'bnm-row--selected' : ''} ${
                    isRowSaving ? 'bnm-row--saving' : ''
                  }`}
                >
                  <td className="bnm-td-sticky bnm-td-check">
                    <Checkbox checked={isSelected} onChange={() => toggleUser(userId)} />
                  </td>
                  <td className="bnm-td-sticky bnm-td-employee">
                    <div className="bnm-user">
                      <Avatar
                        size={32}
                        src={appUserMap.get(userId)?.picture}
                        className={`bnm-avatar ${!generalEnabled ? 'bnm-avatar--off' : ''}`}
                      >
                        {rowUser.initials}
                      </Avatar>
                      <Link className="bnm-user-name" to={`/app/team/collaborators/${userId}`}>
                        {rowUser.fullName}
                      </Link>
                    </div>
                  </td>
                  {visibleGroups.map((g) => {
                    const gid = g.notificationPreferenceGroup;
                    const isGeneral = gid === 0;
                    const user = getUser(gid, userId);
                    return (
                      <React.Fragment key={gid}>
                        <td className="bnm-td-center bnm-group-start">
                          <Switch
                            size="small"
                            checked={user?.enabled ?? false}
                            disabled={isRowSaving || (!isGeneral && !generalEnabled)}
                            onChange={() => toggleGroupEnabled(gid, userId, user?.enabled ?? false)}
                          />
                        </td>
                        {g.preferences.map((pref) => {
                          const userPref = user?.preferences.find(
                            (p) => p.notificationPreference === pref.notificationPreference,
                          );
                          return prefCols(g, pref).map((channel, chIdx) => {
                            const colClass = `bnm-td-center${chIdx === 0 ? ' bnm-col--first' : ''}`;
                            const cellKey = `${gid}-${pref.notificationPreference}-${chIdx}`;
                            // No user record, or a preference with no delivery channel: nothing to toggle.
                            if (!userPref || (!isGeneral && channel === null)) {
                              return (
                                <td key={cellKey} className={colClass}>
                                  <span className="bnm-unavailable">—</span>
                                </td>
                              );
                            }
                            if (isGeneral) {
                              const isOn = userPref.enabled ?? false;
                              return (
                                <td key={cellKey} className={colClass}>
                                  <Checkbox
                                    checked={isOn}
                                    disabled={isRowSaving}
                                    onChange={() =>
                                      toggleGeneralPref(gid, userId, pref.notificationPreference, isOn)
                                    }
                                  />
                                </td>
                              );
                            }
                            const ch = channel as NotificationChannelType;
                            const isOn = userPref.channels.includes(ch);
                            const blocked =
                              !generalEnabled ||
                              !(user?.enabled ?? false) ||
                              !(user?.availableChannels.includes(ch) ?? false);
                            const blockedTitle = !generalEnabled
                              ? t('settings.team.notifications.general-group-disabled')
                              : !(user?.availableChannels.includes(ch) ?? false)
                              ? t('settings.team.notifications.bulk.channel-disabled-in-general')
                              : t('settings.team.notifications.bulk.group-disabled');
                            return (
                              <td key={cellKey} className={colClass}>
                                {blocked ? (
                                  <div className="bnm-blocked" title={blockedTitle}>
                                    ✕
                                  </div>
                                ) : (
                                  <Checkbox
                                    checked={isOn}
                                    disabled={isRowSaving}
                                    onChange={() => toggleCell(gid, userId, pref.notificationPreference, ch, isOn)}
                                  />
                                )}
                              </td>
                            );
                          });
                        })}
                      </React.Fragment>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Spin>
  );
};

export default AllNotificationsMatrix;
