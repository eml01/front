import { useWindowSize } from '@/hooks/use-window-size';
import ActionsDropdown from '@/pages/app/components/ActionsDropdown';
import ActionsDropdownItem from '@/pages/app/components/ActionsDropdownItem';
import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError } from '@/utils';
import { Button, Checkbox, DatePicker, Input, message, Popconfirm, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { debounce } from 'lodash';
import { useQueryClient } from '@tanstack/react-query';
import { GetInvoicesParams, GetInvoicesResponse } from '../api';

interface Props {
  className?: string;
  params: GetInvoicesParams;
  onParamsChange: (partial: Partial<GetInvoicesParams>) => void;
  selectedRowKeys: IAccountingInvoice[];
  setSelectedRowKeys: React.Dispatch<React.SetStateAction<IAccountingInvoice[]>>;
  meta?: GetInvoicesResponse['meta'];
}

const Header: React.FC<Props> = ({
  className,
  params,
  onParamsChange,
  selectedRowKeys,
  setSelectedRowKeys,
  meta,
}) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();
  const queryClient = useQueryClient();
  const [loadingBatchInvoices, setLoadingBatchInvoices] = useState(false);
  const [loadingMarkApproved, setLoadingMarkApproved] = useState(false);
  const { windowSize } = useWindowSize();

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

  const onTypesChange = (types: SelectValue) => {
    onParamsChange({ types: (types as string[]).length > 0 ? (types as string[]) : undefined });
  };

  const onCountriesChange = (countries: SelectValue) => {
    onParamsChange({ countries: (countries as string[]).length > 0 ? (countries as string[]) : undefined });
  };

  const onDatesChange = (dates: any) => {
    if (dates && dates.length === 2) {
      onParamsChange({
        start: dates[0].format('YYYY-MM-DD'),
        end: dates[1].format('YYYY-MM-DD'),
      });
    }
  };

  const onSendBatchInvoices = () => {
    setLoadingBatchInvoices(true);
    const ids = selectedRowKeys
      .filter((invoice) => invoice.customer_id != null)
      .map((invoice) => invoice.id);
    const externalIds = selectedRowKeys
      .filter((invoice) => invoice.customer_id == null)
      .map((invoice) => invoice.id);
    if (ids.length > 0 || externalIds.length > 0) {
      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/send-batch`,
          {
            ids,
            externalIds,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(() => {
          message.success(`All invoices (${selectedRowKeys.length}) has been sent`);
          setSelectedRowKeys([]);
          queryClient.invalidateQueries(['accounting-invoices']);
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          setLoadingBatchInvoices(false);
        });
    }
  };

  const onMarkApprovedInvoices = (send_invoices: boolean) => {
    setLoadingMarkApproved(true);
    const ids = selectedRowKeys.map((invoice) => invoice.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/mark-approved`,
        {
          ids,
          send_invoices,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success(
          `All invoices (${selectedRowKeys.length}) has been approved${
            send_invoices ? ' and sent to the customers' : ''
          }`,
        );
        setSelectedRowKeys([]);
        queryClient.invalidateQueries(['accounting-invoices']);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingMarkApproved(false);
      });
  };

  const onExportInvoices = (format: 'xlsx' | 'xml', column?: 'date' | 'payment_date') => {
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/export`,
        {
          start: params.start,
          end: params.end,
          format,
          column,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('The export file will be sent to accounting@shyfter.co');
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const dates: [Moment, Moment] = [moment(params.start), moment(params.end)];

  return (
    <header className={className}>
      <div className="top">
        <div className="left">
          <h2>
            {meta?.total || 0} Invoices | Total:{' '}
            <span style={{ color: colors.green }}>
              {formatPrice((meta?.total_amount || 0) / 100)}
            </span>
          </h2>
        </div>
        <div className="right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {selectedRowKeys.length > 0 && (
              <Button type="ghost" onClick={onSendBatchInvoices} loading={loadingBatchInvoices}>
                Send invoices by email ({selectedRowKeys.length})
              </Button>
            )}
            {selectedRowKeys.length > 0 && selectedRowKeys.every((record) => record.status === 'unapproved') && (
              <Popconfirm
                title="Do you want to send the invoices to the customers?"
                okText="Yes"
                cancelText="No"
                onConfirm={() => onMarkApprovedInvoices(true)}
                onCancel={() => onMarkApprovedInvoices(false)}
              >
                <Button type="ghost" loading={loadingMarkApproved}>
                  Approve all ({selectedRowKeys.length})
                </Button>
              </Popconfirm>
            )}
            <Button type="primary" onClick={() => history.push('/app/super-admin/accounting/customers')}>
              Customers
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
            <ActionsDropdown
              text="Actions"
              items={[
                <ActionsDropdownItem
                  text="Create new invoice"
                  onClick={() => history.push('/app/super-admin/accounting/invoices/new')}
                  icon="plus"
                />,
                <ActionsDropdownItem
                  text="Export xlsx invoices (date)"
                  onClick={() => onExportInvoices('xlsx', 'date')}
                  icon="download"
                />,
                <ActionsDropdownItem
                  text="Export xlsx invoices (payment_date)"
                  onClick={() => onExportInvoices('xlsx', 'payment_date')}
                  icon="download"
                />,
                <ActionsDropdownItem
                  text="Export xml invoices"
                  onClick={() => onExportInvoices('xml', 'payment_date')}
                  icon="download"
                />,
              ]}
            />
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
          style={{ width: '100%' }}
        />
        <div style={{ width: '100%' }}>
          <Input
            allowClear
            placeholder="Search"
            prefix={<i className="icon-search" />}
            onChange={onSearchChange}
            value={localSearch}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ width: '100%' }}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Countries"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            style={{ width: '100%' }}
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
            value={params.statuses || []}
          >
            <Select.Option key="custom" value="custom">
              Custom
            </Select.Option>
            <Select.Option key="paid" value="paid">
              Paid
            </Select.Option>
            <Select.Option key="unpaid" value="unpaid">
              Unpaid
            </Select.Option>
            <Select.Option key="payment_due" value="payment_due">
              Payment due
            </Select.Option>
            <Select.Option key="approved" value="approved">
              Approved
            </Select.Option>
            <Select.Option key="unapproved" value="unapproved">
              Unapproved
            </Select.Option>
            <Select.Option key="void" value="void">
              Void
            </Select.Option>
            <Select.Option key="processing" value="processing">
              Processing
            </Select.Option>
            <Select.Option key="dispute" value="dispute">
              Dispute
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
            value={params.types || []}
          >
            <Select.Option key="external" value="external">
              External
            </Select.Option>
            <Select.Option key="recurring" value="recurring">
              Recurring
            </Select.Option>
            <Select.Option key="upsell" value="upsell">
              Upsell
            </Select.Option>
            <Select.Option key="service/onboarding" value="service/onboarding">
              Service / Onboarding
            </Select.Option>
            <Select.Option key="onetime" value="onetime">
              One time
            </Select.Option>
            <Select.Option key="yearly" value="yearly">
              Yearly
            </Select.Option>
            <Select.Option key="other" value="other">
              Other
            </Select.Option>
          </Select>
        </div>
        <Checkbox
          checked={!!params.peppol_failed}
          onChange={(e) => onParamsChange({ peppol_failed: e.target.checked || undefined })}
        >
          Peppol failed
        </Checkbox>
        <Checkbox
          checked={!!params.unlinked}
          onChange={(e) => onParamsChange({ unlinked: e.target.checked || undefined })}
        >
          Not linked to an account
        </Checkbox>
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
