import React, { FC, useCallback, useMemo, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Button } from 'antd';
import { Setting } from './types';
import { useTranslation } from 'react-i18next';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { UserSettingsDrawer } from './components';
import { useAppState } from '@/hooks/use-app-state';
import { USER_ROLES } from '@/types/user-role.model';
import { hasFeature, isClockingAccount } from '@/utils';

type UserSettingsProps = {
  className?: string;
};

const UserSettings: FC<UserSettingsProps> = ({ className }) => {
  const { t } = useTranslation();
  const { activeDepartment, features } = useAppState();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedSetting, setSelectedSetting] = useState<Setting | null>(null);

  const handleManageClick = useCallback((setting: Setting) => {
    setSelectedSetting(setting);
    setDrawerVisible(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerVisible(false);
    setSelectedSetting(null);
  }, []);

  const availableSettings = useMemo(() => {
    const settings: Setting[] = [{ name: 'emergency', title: t('USERS.CONTACT_PERSON') }];

    if (hasFeature(features, FeatureSlug.SCHEDULE)) {
      settings.push({ name: 'show_coworkers', title: t('USERS.USER.SETTINGS.SHOW_COWORKER_SCHEDULES') });
    }

    if (
      !isClockingAccount(features) &&
      ['ADMIN'].includes(activeDepartment?.role || '') &&
      activeDepartment?.enablePackages
    ) {
      settings.push({
        name: 'package',
        title: t('USERS.USER.SETTINGS.PACKAGE'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (hasFeature(features, FeatureSlug.DIMONA)) {
      settings.push({
        name: 'dimona_creation',
        title: t('USERS.USER.SETTINGS.DIMONA'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (hasFeature(features, FeatureSlug.SCHEDULE)) {
      settings.push({
        name: 'freeshifts',
        title: t('USERS.USER.SETTINGS.FREE_SHIFT'),
      });
    }

    // @todo - when the new un-availability feat is released, adapt the check accordingly
    if (!isClockingAccount(features) && activeDepartment?.params?.enableAvailability) {
      settings.push({
        name: 'enable_availability',
        title: t('USERS.USER.SETTINGS.AVAILABILITY'),
      });
    }

    if (activeDepartment?.scheduleParams?.enable_change_requests) {
      settings.push({
        name: 'enable_change_requests',
        title: t('USERS.USER.SETTINGS.CHANGE_REQUESTS'),
      });
    }

    if (hasFeature(features, FeatureSlug.LEAVE_REQUESTS) && activeDepartment?.vacationRequests) {
      settings.push({
        name: 'vacation_requests',
        title: t('SETTINGS.ACCOUNT.GENERAL.VACATION_REQUESTS'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (activeDepartment?.homeworking) {
      settings.push({
        name: 'homeworking',
        title: t('SETTINGS.ACCOUNT.GENERAL.HOMEWORKING'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (hasFeature(features, FeatureSlug.SCHEDULE)) {
      settings.push({ name: 'global_schedule', title: t('USERS.USER.SETTINGS.GLOBAL_SCHEDULE') });
    }

    if (activeDepartment?.params?.showExtraHours !== 0) {
      settings.push({
        name: 'display_extra_hours',
        title: t('SETTINGS.ACCOUNT.GENERAL.SHOW_OVERTIME'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (hasFeature(features, FeatureSlug.DIMONA) && activeDepartment?.params?.dimonaShyftClockingCorrection) {
      settings.push({
        name: 'dimona_shyft_clocking_correction',
        title: t('USERS.USER.SETTINGS.USE_CLOCKING_DATA_IN_DIMONA'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (
      hasFeature(features, FeatureSlug.DIMONA) &&
      activeDepartment?.params?.dimona_free_clocking_registration_department
    ) {
      settings.push({
        name: 'dimona_free_clocking_registration',
        title: t('USERS.USER.SETTINGS.CREATE_DIMONA_FROM_FREE_CLOCKING'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (activeDepartment?.scheduleParams?.swap_shift_enabled && hasFeature(features, FeatureSlug.SCHEDULE)) {
      settings.push({ name: 'swap_shift', title: t('USERS.ALLOW_SWAP_SHIFT') });
    }

    if (activeDepartment?.params?.dimona_free_clocking_registration) {
      settings.push({
        name: 'dimona_free_clocking_registration',
        title: t('USERS.AUTO_CLOCKING_DIMONA'),
        userFilter: (user) => !user?.ay_sync,
      });
    }

    if (hasFeature(features, FeatureSlug.CLOCKING) && activeDepartment?.role === 'ADMIN') {
      settings.push({
        name: 'allow_edit_own_clockings',
        title: t('USERS.ALLOW_EDIT_OWN_CLOCKINGS'),
        userFilter: (user) =>
          !user?.ay_sync && (user?.role?.id === USER_ROLES.PLANNING || user?.role?.id === USER_ROLES.HR),
      });
    }

    if (activeDepartment?.ay_core) {
      settings.push({ name: 'ay_sync', title: t('USERS.AY_SYNC') });
    }

    if (activeDepartment?.clockinParams?.enableMobileClockin && hasFeature(features, FeatureSlug.CLOCKING)) {
      settings.push({ name: 'mobile_access', title: t('USERS.CAN_ACCESS_MOBILE') });
    }

    if (hasFeature(features, FeatureSlug.CLOCKING)) {
      settings.push({ name: 'pos_access', title: t('USERS.CAN_ACCESS_POS') });
    }

    return settings;
  }, [t, features, activeDepartment]);

  return (
    <div className={className}>
      <h2>{t('settings.general.user-settings.title')}</h2>
      <div className={'settings-wrapper'}>
        {availableSettings.map((setting) => (
          <div key={setting.name} className={'setting-item'}>
            <p>{setting.title}</p>
            <Button type={'text'} onClick={() => handleManageClick(setting)}>
              {t('GLOBAL.EDIT')}
            </Button>
          </div>
        ))}
      </div>
      <UserSettingsDrawer visible={drawerVisible} selectedSetting={selectedSetting} onClose={handleCloseDrawer} />
    </div>
  );
};

const UserSettingsStyled = styled(UserSettings)`
  .settings-wrapper {
    background-color: white;
    padding: 20px 0;
    border-radius: 10px;
    gap: 5px;

    .setting-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 20px;

      &:hover {
        background-color: ${colors.greyLight};
      }

      p {
        margin: 0;
        font-size: 13px;
        height: fit-content;
      }
    }
  }
`;

export default UserSettingsStyled;
