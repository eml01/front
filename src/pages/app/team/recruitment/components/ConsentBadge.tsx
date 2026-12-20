import Icon from '@/components/icon/Icon';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Chip from './Chip';

type Props = {
  processing: boolean;
  talentPool?: boolean;
};

// A given consent shows as a green chip with a check; a missing one stays a
// quiet muted chip, without any cross.
const ConsentBadge: React.FC<Props> = ({ processing, talentPool }) => {
  const { t } = useTranslation('recruitment');
  return (
    <Badges>
      <Chip
        tone={processing ? 'accent' : undefined}
        muted={!processing}
        icon={processing ? <Icon icon={['fas', 'check']} /> : undefined}
      >
        {t('DRAWER.CONSENT_PROCESSING')}
      </Chip>
      {talentPool !== undefined && (
        <Chip
          tone={talentPool ? 'accent' : undefined}
          muted={!talentPool}
          icon={talentPool ? <Icon icon={['fas', 'check']} /> : undefined}
        >
          {t('DRAWER.CONSENT_TALENT_POOL')}
        </Chip>
      )}
    </Badges>
  );
};

const Badges = styled.span`
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
`;

export default ConsentBadge;
