import React from 'react';
import { useTranslation } from 'react-i18next';

const CompletedCard: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <div className="card completed">
      <h1>{t('SELF_SERVICE.MESSAGES.COMPLETED_TITLE')}</h1>
      <p>{t('SELF_SERVICE.MESSAGES.COMPLETED_CONTENT')}</p>
      <img src={process.env.PUBLIC_URL + '/img/appstores-qr-code.png'} alt="" />
    </div>
  );
};

export default CompletedCard;
