import React, { FC } from 'react';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Button, Input } from 'antd';
import { useTranslation } from 'react-i18next';

type HeaderProps = {
  onFilterChange: (value: string) => void;
  onCreateRequest: () => void;
  className?: string;
};

const Header: FC<HeaderProps> = ({ onFilterChange, onCreateRequest, className }) => {
  const { t } = useTranslation();

  return (
    <div className={className}>
      <Input
        allowClear
        placeholder={t('GLOBAL.SEARCH')}
        suffix={<Icon icon={['fas', 'magnifying-glass']} />}
        onChange={(e) => onFilterChange(e.target.value)}
      />
      <Button onClick={onCreateRequest} type={'primary'}>
        {t('tags.create')}
      </Button>
    </div>
  );
};

export const HeaderStyled = styled(Header)`
  padding-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .ant-input-affix-wrapper {
    width: 210px;
  }
`;
