import React, { useMemo } from 'react';
import styled from 'styled-components';
import { Alert, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import Icon from '@/components/icon/Icon';
import { useDpaeSettings } from '../hooks/use-dpae-settings';

const DPAE_SETTINGS_ROUTE = '/app/settings/hr/dpae';

const FIELD_LABEL_KEYS: Record<string, string> = {
  siret: 'dpae.settings.siret.label',
  ape_code: 'dpae.settings.ape-code.label',
  urssaf_code: 'dpae.settings.urssaf-code.label',
};

type DpaeSettingsBannerProps = {
  className?: string;
};

/**
 * Warning banner shown on the DPAE list and create drawer when the URSSAF
 * settings are missing or incomplete. Keeps users from submitting declarations
 * that the URSSAF would reject (e.g. error 03 for a missing APE code).
 */
const DpaeSettingsBanner: React.FC<DpaeSettingsBannerProps> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { isReady, isComplete, urssafEnabled, missingFields } = useDpaeSettings();

  const missingLabels = useMemo(
    () => missingFields.map((field) => t(FIELD_LABEL_KEYS[field] ?? field)).join(', '),
    [missingFields, t],
  );

  // Don't flash a banner before settings have loaded, and hide it once complete.
  if (!isReady || isComplete) {
    return null;
  }

  const message = urssafEnabled
    ? t('dpae.settings-banner.incomplete-title')
    : t('dpae.settings-banner.disabled-title');

  const description = urssafEnabled
    ? t('dpae.settings-banner.incomplete-description', { fields: missingLabels })
    : t('dpae.settings-banner.disabled-description');

  return (
    <Alert
      className={className}
      type="warning"
      showIcon
      message={message}
      description={description}
      action={
        <Button
          type="primary"
          size="small"
          onClick={() => history.push(DPAE_SETTINGS_ROUTE)}
        >
          {t('dpae.settings-banner.cta')}
          <Icon icon={['fas', 'arrow-up-right-from-square']} style={{ marginLeft: 6 }} />
        </Button>
      }
    />
  );
};

export default styled(DpaeSettingsBanner)`
  margin-bottom: 16px;
`;
