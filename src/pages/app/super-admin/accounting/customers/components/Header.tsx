import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import colors from '@/styles/colors';
import { formatPrice } from '@/utils';
import { Button, DatePicker, Input, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import moment, { Moment } from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { debounce } from 'lodash';
import { GetCustomersParams, GetCustomersResponse } from '../api';

interface Props {
  className?: string;
  params: GetCustomersParams;
  onParamsChange: (partial: Partial<GetCustomersParams>) => void;
  meta?: GetCustomersResponse['meta'];
}

const Header: React.FC<Props> = ({ className, params, onParamsChange, meta }) => {
  const { t, i18n } = useTranslation();
  const history = useHistory();

  const [localSearch, setLocalSearch] = useState(params.q || '');

  const debouncedSearch = useMemo(
    () => debounce((value: string) => onParamsChange({ q: value || undefined }), 500),
    [onParamsChange],
  );

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearch(e.target.value);
    debouncedSearch(e.target.value);
  };

  const onCountriesChange = (countries: SelectValue) => {
    onParamsChange({ countries: (countries as string[]).length > 0 ? (countries as string[]) : undefined });
  };

  const onVatValidatedChange = (vat: SelectValue) => {
    const value = vat as GetCustomersParams['vat'];
    onParamsChange({ vat: value === 'all' ? undefined : value });
  };

  const onWithSubscriptionChange = (subscription: SelectValue) => {
    const value = subscription as GetCustomersParams['subscription'];
    onParamsChange({ subscription: value === 'all' ? undefined : value });
  };

  const onPaidChange = (paid: SelectValue) => {
    const value = paid as GetCustomersParams['paid'];
    onParamsChange({ paid: value === 'all' ? undefined : value });
  };

  const onDatesChange = (dates: any) => {
    if (dates && dates.length === 2) {
      onParamsChange({
        start: dates[0].format('YYYY-MM-DD'),
        end: dates[1].format('YYYY-MM-DD'),
      });
    }
  };

  const dates: [Moment, Moment] = [moment(params.start), moment(params.end)];

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>
            {meta?.total || 0} Customers | Total unpaid:{' '}
            <span style={{ color: colors.red }}>
              -{formatPrice((meta?.total_unpaid_amount || 0) / 100)}
            </span>
          </h2>
        </div>
        <div className="right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
          onChange={onDatesChange}
          renderExtraFooter={() => (
            <RangePickerExtraFooter
              setRangePickerValues={((values: [Moment, Moment]) => {
                onParamsChange({
                  start: values[0].format('YYYY-MM-DD'),
                  end: values[1].format('YYYY-MM-DD'),
                });
              }) as any}
              lastYear={false}
              sinceLastYear
            />
          )}
        />
        <div>
          <Input
            allowClear
            placeholder="Search"
            prefix={<i className="icon-search" />}
            onChange={onSearchChange}
            value={localSearch}
          />
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Countries"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 200 }}
            dropdownMatchSelectWidth={false}
            mode="multiple"
            maxTagCount={1}
            onChange={onCountriesChange}
            value={params.countries || []}
          >
            <Select.Option key="BE" value="BE">
              BE
            </Select.Option>
            <Select.Option key="FR" value="FR">
              FR
            </Select.Option>
            <Select.Option key="ES" value="ES">
              ES
            </Select.Option>
            <Select.Option key="others" value="others">
              Others
            </Select.Option>
          </Select>
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="VAT (not) validated"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 200 }}
            dropdownMatchSelectWidth={false}
            onChange={onVatValidatedChange}
            value={params.vat || 'all'}
          >
            <Select.Option key="all" value="all">
              All VAT
            </Select.Option>
            <Select.Option key="validated" value="validated">
              VAT validated
            </Select.Option>
            <Select.Option key="not_validated" value="not_validated">
              VAT not validated
            </Select.Option>
          </Select>
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Subscription"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 200 }}
            dropdownMatchSelectWidth={false}
            onChange={onWithSubscriptionChange}
            value={params.subscription || 'all'}
          >
            <Select.Option key="all" value="all">
              All subscriptions
            </Select.Option>
            <Select.Option key="month" value="month">
              Month
            </Select.Option>
            <Select.Option key="year" value="year">
              Year
            </Select.Option>
            <Select.Option key="with" value="with">
              With subscription
            </Select.Option>
            <Select.Option key="without" value="without">
              Without subscription
            </Select.Option>
          </Select>
        </div>
        <div>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Paid / Unpaid"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 200 }}
            dropdownMatchSelectWidth={false}
            onChange={onPaidChange}
            value={params.paid || 'all'}
          >
            <Select.Option key="all" value="all">
              Paid and unpaid
            </Select.Option>
            <Select.Option key="paid" value="paid">
              Paid
            </Select.Option>
            <Select.Option key="unpaid" value="unpaid">
              Unpaid
            </Select.Option>
          </Select>
        </div>
      </div>
      <div className="filters">
        {params.start && params.end && (
          <div className="filter">
            <span>
              <i className="icon-calendar-alt" />
              {moment(params.start).locale(i18n.language).format('DD/MM/YYYY')} -{' '}
              {moment(params.end).locale(i18n.language).format('DD/MM/YYYY')}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => {
                  onParamsChange({
                    start: moment().subtract(3, 'month').startOf('month').format('YYYY-MM-DD'),
                    end: moment().endOf('month').format('YYYY-MM-DD'),
                  });
                }}
              />
            </span>
          </div>
        )}
        {params.q && (
          <div className="filter">
            <span>
              <i className="icon-search" /> {params.q}{' '}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => {
                  setLocalSearch('');
                  onParamsChange({ q: undefined });
                }}
              />
            </span>
          </div>
        )}
        {params.countries && params.countries.length > 0 && (
          <div className="filter">
            <span>
              <i className="icon-user" />
              {params.countries.join(', ')}
              <i
                className="icon-cancel"
                style={{ cursor: 'pointer', backgroundColor: '#cbcbcb', marginLeft: 5, borderRadius: 5 }}
                onClick={() => onCountriesChange([])}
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
