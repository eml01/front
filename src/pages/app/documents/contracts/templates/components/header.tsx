import { Button, Input } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const Header: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();

  const onCreateNewContractTemplate = () => {
    history.push('/app/documents/contracts/templates/new');
  };

  return (
    <header className={className}>
      <div className="left">
        <h2>{t('general.contract-templates')}</h2>
      </div>
      <div className="right">
        <Input allowClear placeholder={t('general.search')} suffix={<i className="icon-search"></i>} />
        <Button type="primary" onClick={onCreateNewContractTemplate}>
          <i className="icon-plus" />
          {t('documents.contracts.templates.create-contract-template')}
        </Button>
      </div>
    </header>
  );
};

export default styled(Header)`
  display: flex;
  align-items: center;
  justify-content: space-between;

  .right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;
