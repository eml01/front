import React, { FC } from 'react';
import styled from 'styled-components';
import { Button, Input } from 'antd';
import { useTranslation } from 'react-i18next';

type HeaderProps = {
  className?: string;
  disabled: boolean;
  onSearchChange: (newSearch: string) => void;
  onCreate: () => void;
};

const Header: FC<HeaderProps> = ({ className, disabled, onSearchChange, onCreate }) => {
  const { t } = useTranslation();

  return (
    <header className={className}>
      <Input
        disabled={disabled}
        allowClear
        placeholder={t('GLOBAL.SEARCH')}
        suffix={<i className="icon-search"></i>}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <Button type="primary" onClick={onCreate}>
        {t('GLOBAL.NEW')}
      </Button>
    </header>
  );
};

export default styled(Header)`
  flex-direction: row;
  gap: 15px;

  .ant-input-affix-wrapper {
    width: 20%;
    min-width: 150px;
  }

  button {
    width: fit-content;
    margin: 0 !important;
  }
`;
