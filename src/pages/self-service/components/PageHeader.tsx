import React from 'react';
import { useTranslation } from 'react-i18next';
import { V4SelfServiceForm } from '../types';

const LANGUAGES = ['fr', 'nl', 'en', 'es'];

type Props = {
  department?: V4SelfServiceForm['department'];
};

const PageHeader: React.FC<Props> = ({ department }) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const activeLanguage = (i18n.language || 'en').split('-')[0];

  return (
    <header className="page-header">
      <div className="header-content">
        <div className="titles">
          <span className="brand">SHYFTER</span>
          <h1>{t('SELF_SERVICE.TITLE')}</h1>
          {!!department?.company && (
            <p className="subtitle">
              {t('self-service.subtitle')} <strong>{department.company}</strong>
            </p>
          )}
        </div>
        <div className="header-right">
          {!!department?.picture && <img src={department.picture} alt="" />}
          <div className="languages">
            {LANGUAGES.map((language) => (
              <button
                key={language}
                type="button"
                className={activeLanguage === language ? 'active' : ''}
                onClick={() => i18n.changeLanguage(language)}
              >
                {language.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
};

export default PageHeader;
