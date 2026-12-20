import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import moment from 'moment/moment';
import React, { FC, useContext, useEffect, useState } from 'react';
import ModalYesterdayTurnover from './ModalYesterdayTurnover';

const DailyTurnover: FC<{ widgetsLoading: boolean }> = ({ widgetsLoading }) => {
  const {
    state: { activeDepartment, features, featuresContext },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const [visible, setVisible] = useState(false);

  const integration =
    hasFeature(features, FeatureSlug.RESTOMAX) ||
    hasFeature(features, FeatureSlug.LIGHTSPEED) ||
    hasFeature(features, FeatureSlug.GROWZER) ||
    hasFeature(features, FeatureSlug.ODOO) ||
    hasFeature(features, FeatureSlug.POPINA) ||
    hasFeature(features, FeatureSlug.DVORE) ||
    hasFeature(features, FeatureSlug.IZIPASS) ||
    hasFeature(features, FeatureSlug.GRAINZ) ||
    hasFeature(features, FeatureSlug.ZELTY);

  useEffect(() => {
    if (
      !widgetsLoading &&
      activeDepartment?.params?.enableTurnover &&
      activeDepartment.accountType !== 'TRIAL' &&
      activeDepartment.accountType !== 'TRIAL_UNCONFIRMED' &&
      hasFeature(features, FeatureSlug.PERFORMANCE) &&
      userDetails?.params?.access?.manage_productivity &&
      localStorage.getItem(`${activeDepartment?.id}_hideTurnover`) !== moment().format('YYYY-MM-DD') &&
      !integration
    ) {
      setVisible(true);
    }
  }, [activeDepartment, widgetsLoading, userDetails]);

  if (!visible) {
    return null;
  }

  return <ModalYesterdayTurnover visible={visible} onClose={() => setVisible(false)} />;
};

export default DailyTurnover;
