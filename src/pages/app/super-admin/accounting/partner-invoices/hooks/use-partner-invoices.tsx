import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice, IAccountingInvoiceFilters } from '@/types/super-admin/accounting/index.model';
import { formatPrice, getContrast, handleError } from '@/utils';
import { Button, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import Amex from '../../customers/customer/components/amex';
import Bank from '../../customers/customer/components/bank';
import Mastercard from '../../customers/customer/components/mastercard';
import Sepa from '../../customers/customer/components/sepa';
import Visa from '../../customers/customer/components/visa';

export const usePartnerInvoices = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [dates, setDates] = useState<[Moment, Moment]>(() => {
    const storedDates = localStorage.getItem('accounting.partner-invoices.dates');
    if (storedDates) {
      try {
        const parsedDates = JSON.parse(storedDates);
        if (parsedDates && parsedDates.length === 2) {
          return [moment(parsedDates[0]), moment(parsedDates[1])];
        }
      } catch (error) {
        console.error('Error parsing dates from localStorage:', error);
      }
    }
    return [moment().subtract(3, 'month').startOf('month'), moment().endOf('month')];
  });
  const [filters, setFilters] = useState<IAccountingInvoiceFilters>({
    search: '',
    statuses: [],
    types: [],
    countries: [],
  });

  const [invoices, setInvoices] = useState<IAccountingInvoice[]>([]);
  const [columns, setColumns] = useState<ColumnsType<IAccountingInvoice>>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(false);

  useEffect(() => {
    setColumns([
      {
        key: 'invoice_id',
        dataIndex: 'invoice_id',
        title: 'ID',
        render: (text: string, invoice: IAccountingInvoice) => {
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>{text}</span>
              {(invoice as any).partner_name && (
                <span style={{ fontSize: 11, color: colors.grey }}>{(invoice as any).partner_name}</span>
              )}
              {invoice.created_by && (
                <span style={{ fontSize: 11, color: colors.grey }}>{invoice.created_by}</span>
              )}
            </div>
          );
        },
      },
      {
        key: 'account',
        dataIndex: 'account',
        title: 'Customer',
        render: (_: string, invoice: IAccountingInvoice) => {
          if (!invoice.company) return;

          let pm = null;
          let svg = (
            <div style={{ transform: 'scale(0.8)' }}>
              <Bank />
            </div>
          );
          if (invoice.payment_methods.length == 1) {
            pm = invoice.payment_methods[0];
          }
          if (invoice.payment_methods.length > 1) {
            pm = invoice.payment_methods.find((pm) => pm.default);
            if (!pm) {
              pm = invoice.payment_methods[0];
            }
          }

          if (pm && pm.method_type == 'sepa_debit') {
            svg = (
              <div style={{ transform: 'scale(0.8)' }}>
                <Sepa />
              </div>
            );
          } else if (pm && pm.card_brand == 'visa') {
            svg = (
              <div style={{ transform: 'scale(0.8)' }}>
                <Visa />
              </div>
            );
          } else if (pm && pm.card_brand == 'mastercard') {
            svg = (
              <div style={{ transform: 'scale(0.8)' }}>
                <Mastercard />
              </div>
            );
          } else if (pm && pm.card_brand == 'amex') {
            svg = (
              <div style={{ transform: 'scale(0.8)' }}>
                <Amex />
              </div>
            );
          }

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {svg}
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  history.push(`/app/super-admin/accounting/customers/${invoice.customer_id}`);
                }}
                type="ghost"
                style={{ display: 'flex', alignItems: 'center' }}
              >
                {invoice.linked_department ? invoice.linked_department.company : invoice.company}
              </Button>
            </div>
          );
        },
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, invoice: IAccountingInvoice) => {
          let background = colors.green;
          switch (invoice.status) {
            case 'payment_due':
            case 'unpaid':
              background = colors.redDark;
              break;
            case 'unapproved':
            case 'void':
              background = colors.lightBlack;
              break;
            case 'processing':
              background = colors.orange;
              break;
            case 'dispute':
              background = colors.blueLight;
              break;
            case 'approved':
              background = colors.purple;
              break;
          }
          return (
            <span
              className="badge-uppercase"
              style={{
                backgroundColor: background,
                color: getContrast(background),
              }}
            >
              {invoice.status}
            </span>
          );
        },
      },
      {
        key: 'invoice_type',
        dataIndex: 'invoice_type',
        title: 'Type',
        render: (_: string, invoice: IAccountingInvoice) => {
          let background = colors.green;
          switch (invoice.invoice_type) {
            case 'onetime':
              background = colors.redDark;
              break;
            case 'service/onboarding':
              background = colors.blueLight;
              break;
            case 'yearly':
              background = colors.purple;
              break;
            case 'other':
              background = colors.lightBlack;
              break;
          }
          return (
            <span
              className="badge-uppercase"
              style={{
                backgroundColor: background,
                color: getContrast(background),
              }}
            >
              {invoice.invoice_type}
            </span>
          );
        },
      },
      {
        key: 'total',
        dataIndex: 'total',
        title: 'Total',
        sorter: (a: IAccountingInvoice, b: IAccountingInvoice) => a.total - b.total,
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'date',
        dataIndex: 'date',
        title: 'Date',
        sorter: (a: IAccountingInvoice, b: IAccountingInvoice) => moment(a.date).unix() - moment(b.date).unix(),
        render: (text: string) => {
          return moment(text).format('L');
        },
      },
      {
        key: 'actions',
        dataIndex: 'actions',
        title: 'Actions',
        render: (_: string, invoice: IAccountingInvoice) => {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Tooltip overlay="Edit invoice">
                <Button
                  type="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    history.push(`/app/super-admin/accounting/partner-invoices/${invoice.id}`);
                  }}
                >
                  <i className="icon-edit" />
                </Button>
              </Tooltip>
              {(invoice.invoice_pdf || invoice.pdf) && (
                <Tooltip overlay="Download invoice">
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(invoice.pdf ? invoice.pdf : invoice.invoice_pdf, '_blank');
                    }}
                  >
                    <i className="icon-download" />
                  </Button>
                </Tooltip>
              )}
            </div>
          );
        },
      },
    ]);
  }, []);

  useEffect(() => {
    getInvoices();
  }, [dates]);

  const getInvoices = () => {
    setLoadingInvoices(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partner-invoices`, {
        params: {
          departmentId: activeDepartmentId,
          start: dates[0] ? dates[0].format('YYYY-MM-DD') : undefined,
          end: dates[1] ? dates[1].format('YYYY-MM-DD') : undefined,
        },
      })
      .then(({ data }) => {
        setInvoices(data.invoices);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingInvoices(false);
      });
  };

  return {
    loadingInvoices,
    columns,
    invoices,
    setInvoices,
    filters,
    setFilters,
    dates,
    setDates,
    getInvoices,
  };
};
