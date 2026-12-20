import { Input, Space } from 'antd';
import debounce from 'lodash/debounce';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  className?: string;
  disabled: boolean;
  onSearchChange: (value: string) => void;
};

const Header: React.FC<Props> = ({ className, disabled, onSearchChange }) => {
  const { t } = useTranslation();
  const [localSearch, setLocalSearch] = useState<string>('');

  const debouncedSearch = useMemo(() => debounce(onSearchChange, 400), [onSearchChange]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalSearch(value);
    debouncedSearch(value);
  };

  return (
    <header className={className}>
      <div className="left">
        <Space>
          <Input
            disabled={disabled}
            allowClear
            placeholder={t('GLOBAL.SEARCH')}
            suffix={<i className="icon-search"></i>}
            value={localSearch}
            onChange={onChange}
          />
        </Space>
      </div>
    </header>
  );
};

export default styled(Header)`
  @media screen and (max-width: 900px) {
    flex-direction: column;
    gap: 15px;

    .left {
      .ant-space {
        width: 100%;
        .ant-space-item {
          width: 100%;
          input {
            width: 100%;
          }
        }
      }
    }
  }
`;
