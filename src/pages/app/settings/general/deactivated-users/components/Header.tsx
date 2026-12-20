import { Input, Space } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  disabled: boolean;
  onSearchChange: (e: React.ChangeEvent) => void;
}

const Header: React.FC<Props> = ({ className, disabled, onSearchChange }) => {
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
            onChange={onSearchChange}
          />
        </Space>
      </div>
      <div className="right">
        <div className="actions">
          {/* <Button type="primary" style={{ minWidth: '160px' }} onClick={onCreate}>
            {t('TASKS.CREATE_TASK')}
          </Button> */}
        </div>
      </div>
    </header>
  );
};

export default styled(Header)`
  .right {
    .actions {
      button {
        width: 150px;
      }
    }
  }

  @media screen and (max-width: 900px) {
    flex-direction: column;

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
