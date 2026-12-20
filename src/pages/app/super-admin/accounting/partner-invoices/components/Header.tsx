import { useWindowSize } from '@/hooks/use-window-size';
import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import colors from '@/styles/colors';
import { IAccountingInvoice, IAccountingInvoiceFilters } from '@/types/super-admin/accounting/index.model';
import { formatPrice } from '@/utils';
import { Button, DatePicker, Input, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import moment, { Moment } from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  filters: IAccountingInvoiceFilters;
  dates: [Moment, Moment];
  filtered: IAccountingInvoice[];
  setFilters: React.Dispatch<React.SetStateAction<IAccountingInvoiceFilters>>;
  setDates: React.Dispatch<React.SetStateAction<[Moment, Moment]>>;
}

const Header: React.FC<Props> = ({ className, filters, setFilters, dates, setDates, filtered }) => {
  const { t, i18n } = useTranslation();
  const history = useHistory();
  const { windowSize } = useWindowSize();

  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, search: e.target.value });
  };

  const onStatusesChange = (statuses: SelectValue) => {
    setFilters({ ...filters, statuses: statuses as string[] });
  };

  const onTypesChange = (types: SelectValue) => {
    setFilters({ ...filters, types: types as string[] });
  };

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>
            {filtered.length} Partner Invoices | Total:{' '}
            <span style={{ color: colors.green }}>
              {formatPrice(filtered.reduce((sum, invoice) => sum + invoice.total / 100, 0))}
            </span>
          </h2>
        </div>
        <div className="right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button type="primary" onClick={() => history.push('/app/super-admin/accounting/customers')}>
              Customers
            </Button>
            <Button
              type="primary"
              onClick={() => history.push('/app/super-admin/accounting/invoices')}
              style={{ backgroundColor: colors.orange, borderColor: colors.orange }}
            >
              Invoices
            </Button>
            <Button
              type="primary"
              onClick={() => history.push('/app/super-admin/accounting/credit-notes')}
              style={{ backgroundColor: colors.lightBlack, borderColor: colors.lightBlack }}
            >
              Credit notes
            </Button>
            <Button
              type="primary"
              onClick={() => history.push('/app/super-admin/accounting/subscriptions')}
              style={{ backgroundColor: colors.purple, borderColor: colors.purple }}
            >
              Subscriptions
            </Button>
          </div>
        </div>
      </div>
      <div
        className="bottom"
        style={{
          display: 'flex',
          flexDirection: windowSize.innerWidth < 900 ? 'column' : 'row',
          alignItems: 'flex-start',
        }}
      >
        <DatePicker.RangePicker
          allowClear={false}
          getPopupContainer={(trigger) => trigger}
          format={'L'}
          value={dates}
          onChange={(dates: any) => setDates(dates)}
          renderExtraFooter={() => <RangePickerExtraFooter setRangePickerValues={setDates} lastYear={false} />}
          style={{ width: '100%' }}
        />
        <div style={{ width: '100%' }}>
          <Input
            allowClear
            placeholder="Search"
            prefix={<i className="icon-search" />}
            onChange={onSearchChange}
            value={filters.search}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ width: '100%' }}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Status"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: '100%' }}
            dropdownMatchSelectWidth={false}
            mode="multiple"
            maxTagCount={1}
            onChange={onStatusesChange}
            value={filters.statuses}
          >
            <Select.Option key="approved" value="approved">
              Approved
            </Select.Option>
            <Select.Option key="paid" value="paid">
              Paid
            </Select.Option>
            <Select.Option key="void" value="void">
              Void
            </Select.Option>
          </Select>
        </div>
        <div style={{ width: '100%' }}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Types"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: '100%' }}
            dropdownMatchSelectWidth={false}
            mode="multiple"
            maxTagCount={1}
            onChange={onTypesChange}
            value={filters.types}
          >
            <Select.Option key="recurring" value="recurring">
              Recurring
            </Select.Option>
          </Select>
        </div>
      </div>
      <div className="filters">
        {dates && (
          <div className="filter">
            <span>
              <i className="icon-calendar-alt" />
              {dates[0].locale(i18n.language).format('DD/MM/YYYY')} -{' '}
              {dates[1].locale(i18n.language).format('DD/MM/YYYY')}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => {
                  setDates([moment().startOf('month'), moment().endOf('month')]);
                }}
              />
            </span>
          </div>
        )}
        {filters.search !== '' && (
          <div className="filter">
            <span>
              <i className="icon-search" /> {filters.search}{' '}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => {
                  setFilters({ ...filters, search: '' });
                }}
              />
            </span>
          </div>
        )}
        {filters.statuses.length > 0 && (
          <div className="filter">
            <span>
              <i className="icon-user" />
              {filters.statuses.join(', ')}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => onStatusesChange([])}
              />
            </span>
          </div>
        )}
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
