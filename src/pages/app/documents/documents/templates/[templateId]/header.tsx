import { Button } from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  loading: boolean;
  form: FormInstance<any>;
}

const Header: React.FC<Props> = ({ className, loading, form }) => {
  const { t } = useTranslation();
  const { templateId } = useParams<any>();
  const history = useHistory();

  const newTemplate = templateId == 'new';

  return (
    <header className={className}>
      <div className="left">
        <h2>
          {newTemplate
            ? t('documents.documents.templates.new-document-template')
            : t('documents.documents.templates.edit-document-template')}
        </h2>
      </div>
      <div className="right">
        <Button loading={loading} type="primary" onClick={() => form.submit()}>
          {t('GLOBAL.SAVE')}
        </Button>
        <Button
          type="primary"
          danger
          onClick={() => {
            history.push('/app/documents/documents/templates');
          }}
        >
          {t('GLOBAL.BACK')}
        </Button>
      </div>
    </header>
  );
};

export default styled(Header)`
  .right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;
