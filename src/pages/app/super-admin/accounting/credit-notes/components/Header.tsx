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
import { GetCreditNotesParams, GetCreditNotesResponse } from '../api';

interface Props {
  className?: string;
  params: GetCreditNotesParams;
  onParamsChange: (partial: Partial<GetCreditNotesParams>) => void;
  meta?: GetCreditNotesResponse['meta'];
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

  const onStatusesChange = (statuses: SelectValue) => {
    onParamsChange({ statuses: (statuses as string[]).length > 0 ? (statuses as string[]) : undefined });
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
            {meta?.total || 0} Credit notes | Total: {formatPrice((meta?.total_amount || 0) / 100)}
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
            placeholder="Status"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: 250 }}
            dropdownMatchSelectWidth={false}
            mode="multiple"
            maxTagCount={1}
            onChange={onStatusesChange}
            value={params.statuses || []}
          >
            <Select.Option key="adjusted" value="adjusted">
              Adjusted
            </Select.Option>
            <Select.Option key="refunded" value="refunded">
              Refunded
            </Select.Option>
            <Select.Option key="refund_due" value="refund_due">
              Refund due
            </Select.Option>
            <Select.Option key="voided" value="voided">
              Voided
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
                    start: moment().startOf('month').format('YYYY-MM-DD'),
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
        {params.statuses && params.statuses.length > 0 && (
          <div className="filter">
            <span>
              <i className="icon-user" />
              {params.statuses.join(', ')}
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
