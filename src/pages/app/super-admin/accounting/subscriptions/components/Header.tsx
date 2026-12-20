import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingSubscription, IAccountingSubscriptionFilters } from '@/types/super-admin/accounting/index.model';
import { Button, DatePicker, Input, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import moment, { Moment } from 'moment';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  filters: IAccountingSubscriptionFilters;
  dates: [Moment, Moment];
  filtered: IAccountingSubscription[];
  setFilters: React.Dispatch<React.SetStateAction<IAccountingSubscriptionFilters>>;
  setDates: React.Dispatch<React.SetStateAction<[Moment, Moment]>>;
}

const Header: React.FC<Props> = ({ className, filters, setFilters, dates, setDates, filtered }) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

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
        <h2>
          {filtered.length} Subscriptions | Total active: {filtered.filter((sub) => sub.status == 'active').length}
        </h2>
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
              onClick={() => history.push('/app/super-admin/accounting/partner-invoices')}
              style={{ backgroundColor: colors.green, borderColor: colors.green }}
            >
              Partner invoices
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
            mode="multiple"
            maxTagCount={1}
            onChange={onStatusesChange}
            value={filters.statuses}
          >
            <Select.Option key="active" value="active">
              Active
            </Select.Option>
            <Select.Option key="pending" value="pending">
              Pending
            </Select.Option>
            <Select.Option key="paused" value="paused">
              Paused
            </Select.Option>
            <Select.Option key="cancelled" value="cancelled">
              Cancelled
            </Select.Option>
          </Select>
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Types"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 250 }}
            dropdownMatchSelectWidth={false}
            mode="multiple"
            maxTagCount={1}
            onChange={onTypesChange}
            value={filters.types}
          >
            <Select.Option key="month" value="month">
              Month
            </Select.Option>
            <Select.Option key="year" value="year">
              Year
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
