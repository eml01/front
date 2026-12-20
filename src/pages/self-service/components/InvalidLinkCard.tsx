import React from 'react';
import { useTranslation } from 'react-i18next';

const InvalidLinkCard: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <div className="card completed">
      <h1>{t('self-service.invalid-link')}</h1>
    </div>
  );
};

export default InvalidLinkCard;
