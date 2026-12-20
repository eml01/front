import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import { IAccountingQuote, IAccountingQuoteFilters } from '@/types/super-admin/accounting/index.model';
import { Button, DatePicker, Input, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import { Moment } from 'moment';
import React from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  filtered: IAccountingQuote[];
  dates: [Moment, Moment];
  filters: IAccountingQuoteFilters;
  status: 'unpaid' | 'paid';
  setDates: React.Dispatch<React.SetStateAction<[Moment, Moment]>>;
  setFilters: React.Dispatch<React.SetStateAction<IAccountingQuoteFilters>>;
  setStatus: React.Dispatch<React.SetStateAction<'unpaid' | 'paid'>>;
}

const Header: React.FC<Props> = ({ className, filtered, dates, setDates, filters, setFilters, status, setStatus }) => {
  const history = useHistory();

  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, search: e.target.value });
  };

  const onStatusesChange = (status: SelectValue) => {
    setStatus(status as any);
  };

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>{filtered.length} Quotes</h2>
        </div>
        <div className="right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button
              onClick={() => {
                history.push('/app/super-admin/accounting/quotes/new');
              }}
              type="primary"
              disabled
            >
              <i className="icon-plus" /> Create new quote
            </Button>
          </div>
        </div>
      </div>
      <div className="bottom">
        <DatePicker.RangePicker
          allowClear={false}
          getPopupContainer={(trigger) => trigger}
          format={'L'}
          value={dates}
          onChange={(dates: any) => setDates(dates)}
          renderExtraFooter={() => <RangePickerExtraFooter setRangePickerValues={setDates} lastYear={false} />}
        />
        <div>
          <Input
            allowClear
            placeholder="Search"
            prefix={<i className="icon-search" />}
            onChange={onSearchChange}
            value={filters.search}
          />
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Status"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 250 }}
            dropdownMatchSelectWidth={false}
            onChange={onStatusesChange}
            value={status}
          >
            <Select.Option key="paid" value="paid">
              Paid
            </Select.Option>
            <Select.Option key="unpaid" value="unpaid">
              Unpaid
            </Select.Option>
          </Select>
        </div>
      </div>
    </header>
  );
};

export default styled(Header)`
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  h2 {
    font-weight: bold;
    margin: 0;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .bottom {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .filters {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;

    .filter {
      background-color: #efefef;
      border-radius: 8px;
      padding: 3px 12px;
      position: relative;
    }

    .filter .icon-cancel {
      display: none;
      transition: display 0.2s ease;
    }

    .filter:hover .icon-cancel {
      display: inline-block;
    }
  }
`;
