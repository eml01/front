import { Button, Input, Space } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  disabled: boolean;
  setTerm: React.Dispatch<React.SetStateAction<string | null>>;
  onCreate: () => void;
}

const Header: React.FC<Props> = ({ className, disabled, setTerm, onCreate }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  return (
    <header className={className}>
      <div className="left">
        <Space>
          <Input
            disabled={disabled}
            allowClear
            placeholder={t('GLOBAL.SEARCH')}
            suffix={<i className="icon-search"></i>}
            onChange={(e) => setTerm((e.target as HTMLInputElement).value)}
          />
        </Space>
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

    .right {
      .actions {
        button {
          width: 100%;
          margin: 0 !important;
        }
      }
    }
  }
`;
