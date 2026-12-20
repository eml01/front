import { IUser } from '@/types/user.model';
import { Button, DatePicker, Select, Space } from 'antd';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

interface Props {
  className?: string;
  rangePickerValues: [Moment, Moment];
  setRangePickerValues: React.Dispatch<React.SetStateAction<[Moment, Moment]>>;
  selectUsers: string[];
  setSelectedUsers: React.Dispatch<React.SetStateAction<string[]>>;
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  categories: string[];
  loadingUsers: boolean;
  users: IUser[];
  selectedRowKeys: IUser[];
  onBulkDownload: () => void;
  loadingBulkDownload: boolean;
}

const Header: React.FC<Props> = ({
  className,
  rangePickerValues,
  setRangePickerValues,
  selectUsers,
  setSelectedUsers,
  selectedCategories,
  setSelectedCategories,
  categories,
  loadingUsers,
  users,
  selectedRowKeys,
  onBulkDownload,
  loadingBulkDownload,
}) => {
  const { RangePicker } = DatePicker;
  const { t } = useTranslation(undefined, { useSuspense: false });

  return (
    <header className={className}>
      <div className="left">
        <Space>
          <RangePicker
            allowClear={false}
            getPopupContainer={(trigger) => trigger}
            format={'L'}
            value={rangePickerValues}
            onChange={(e: any) => {
              setRangePickerValues(e);
            }}
          />
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            clearIcon
            allowClear
            mode="multiple"
            maxTagTextLength={10}
            maxTagCount={3}
            placeholder={t('GLOBAL.USERS')}
            loading={loadingUsers}
            disabled={loadingUsers}
            value={selectUsers}
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            onChange={(e) => {
              setSelectedUsers(e);
            }}
          >
            {users?.map((user) => {
              const { recordId, displayName } = user;
              return (
                <Option key={`user_${recordId}`} value={recordId!}>
                  {displayName}
                </Option>
              );
            })}
          </Select>
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            allowClear
            mode="multiple"
            maxTagTextLength={10}
            maxTagCount={3}
            placeholder={t('GLOBAL.USER_CATEGORY_SHORT')}
            loading={loadingUsers}
            disabled={loadingUsers}
            value={selectedCategories}
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            onChange={(e) => {
              setSelectedCategories(e);
            }}
          >
            {categories.map((category) => (
              <Option key={`category_${category}`} value={category}>
                {category}
              </Option>
            ))}
          </Select>
        </Space>
      </div>
      <div className="right">
        <Button
          type="primary"
          loading={loadingBulkDownload}
          disabled={selectedRowKeys.length === 0}
          onClick={onBulkDownload}
        >
          {t('GLOBAL.DOWNLOAD')} ({selectedRowKeys.length})
        </Button>
      </div>
    </header>
  );
};

export default styled(Header)`
  .left {
    .ant-space {
      .ant-space-item {
        &:nth-child(2) {
          .ant-select {
            width: 400px;
          }
        }
        &:nth-child(3) {
          .ant-select {
            width: 250px;
          }
        }
      }
    }
  }
  @media screen and (max-width: 900px) {
    .left {
      width: 100%;
      .ant-space {
        flex-direction: column;
        align-items: flex-start;
        width: 100%;

        .ant-space-item {
          width: 100%;

          .ant-picker {
            width: 100%;
          }

          &:nth-child(2) {
            .ant-select {
              width: 100%;
            }
          }

          &:nth-child(3) {
            .ant-select {
              width: 100%;
            }
          }
        }
      }
    }
  }
`;
