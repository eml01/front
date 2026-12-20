import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IUser } from '@/types/user.model';
import { hasFeature, isCountry, isManagedByAgency } from '@/utils';
import { Tooltip } from 'antd';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';

type NissWarningProps = {
  user?: IUser;
};

// todo - move icon to font awesome
const NissWarning: FC<NissWarningProps> = ({ user }) => {
  const { t } = useTranslation();
  const { activeDepartment, features, featuresContext } = useAppState();

  // Someone supplied by an agency has their national number held by that
  // agency, not by this client: the client cannot fill it in, and the field is
  // hidden on their file, so flagging it here is noise. Everybody else keeps
  // the warning.
  if (isManagedByAgency(user)) {
    return null;
  }

  if (
    !(
      isCountry(activeDepartment!, ['BE']) &&
      activeDepartment?.params?.niss_flagging_enabled &&
      (user?.hrPartner !== null || (hasFeature(features, FeatureSlug.DIMONA) && user?.dimona && user?.dimonaQualify))
    )
  ) {
    return null;
  }

  return (
    <Tooltip title={t('team.general.niss-warning')}>
      <Icon icon={['fas', 'triangle-exclamation']} color={colors.orange} />
    </Tooltip>
  );
};

export default NissWarning;
