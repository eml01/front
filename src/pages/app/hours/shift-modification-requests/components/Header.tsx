import React from 'react';
import { Input, Select, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  disabled: boolean;
  onSearchChange?: (e: React.ChangeEvent) => void;
  onRequestStatusChange: (
    status:
      | 'ALL'
      | 'REQUEST_OPEN'
      | 'REQUEST_APROVED'
      | 'REQUEST_CLOSED'
      | 'REQUEST_TRANSFERRED'
      | 'REQUEST_PENDING',
  ) => void;
}

const Header: React.FC<Props> = ({ className, onSearchChange, disabled, onRequestStatusChange }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  const requestStatuses: { [$key: string]: string } = {
    ALL: 'GLOBAL.ALL',
    REQUEST_OPEN: 'SCHEDULE.CHANGE_REQUESTS.STATUS.REQUEST_OPEN',
    REQUEST_APROVED: 'SCHEDULE.CHANGE_REQUESTS.STATUS.REQUEST_APROVED',
    REQUEST_CLOSED: 'SCHEDULE.CHANGE_REQUESTS.STATUS.REQUEST_CLOSED',
    REQUEST_TRANSFERRED: 'SCHEDULE.CHANGE_REQUESTS.STATUS.REQUEST_TRANSFERRED',
    REQUEST_PENDING: 'SCHEDULE.CHANGE_REQUESTS.STATUS.REQUEST_PENDING',
  };

  return (
    <header className={className}>
      <div className="left">
        <h2 style={{ marginLeft: 0 }}>{t('SCHEDULE.CHANGE_REQUESTS.TITLE')}</h2>
      </div>
      <div className="right">
        <Select
          defaultValue={'ALL'}
          placeholder={t('SCHEDULE.CHANGE_REQUESTS.REQUEST_STATUS')}
          dropdownMatchSelectWidth={false}
          onChange={(value: any) => onRequestStatusChange(value)}
        >
          {Object.keys(requestStatuses).map((key) => (
            <Select.Option key={key} value={key}>
              {t(requestStatuses[key])}
            </Select.Option>
          ))}
        </Select>
        <Space>
          <Input
            disabled={disabled}
            allowClear
            placeholder={t('GLOBAL.SEARCH')}
            suffix={<i className="icon-search"></i>}
            width={190}
            onChange={onSearchChange}
          />
        </Space>
      </div>
    </header>
  );
};

const HeaderStyled = styled(Header)`
  .right {
    display: flex;
    gap: 10px;
  }
  
  .ant-select {
    width: 200px;
  }
`;

export default HeaderStyled;
