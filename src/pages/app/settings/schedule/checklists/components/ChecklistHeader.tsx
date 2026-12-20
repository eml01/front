import React, { FC } from 'react';
import styled from 'styled-components';
import { Button, Input } from 'antd';
import { useTranslation } from 'react-i18next';

type ChecklistHeaderProps = {
  onCreate: () => void;
  onSearchChange: (search: string) => void;
  className?: string;
};

const ChecklistHeader: FC<ChecklistHeaderProps> = ({ onCreate, onSearchChange, className }) => {
  const { t } = useTranslation();

  return (
    <header className={className}>
      <div className="left">
        <Input
          allowClear
          placeholder={t('GLOBAL.SEARCH')}
          suffix={<i className="icon-search"></i>}
          onChange={(e) => onSearchChange(e.currentTarget.value)}
        />
      </div>
      <div className="right">
        <div className="actions">
          <Button type="primary" onClick={onCreate}>
            {t('GLOBAL.NEW')}
          </Button>
        </div>
      </div>
    </header>
  );
};

export const ChecklistHeaderStyled = styled(ChecklistHeader)``;
