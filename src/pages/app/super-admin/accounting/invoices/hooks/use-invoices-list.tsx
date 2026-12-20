import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { formatPrice, getContrast, handleError } from '@/utils';
import Icon from '@/components/icon/Icon';
import { Button, message, Popconfirm, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Amex from '../../customers/customer/components/amex';
import Bank from '../../customers/customer/components/bank';
import Mastercard from '../../customers/customer/components/mastercard';
import Sepa from '../../customers/customer/components/sepa';
import Visa from '../../customers/customer/components/visa';
import { GetInvoicesParams, getInvoices } from '../api';

export const useInvoicesList = (params: GetInvoicesParams) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [columns, setColumns] = useState<ColumnsType<IAccountingInvoice>>([]);
  const [invoiceToLinkToAccount, setInvoiceToLinkToAccount] = useState<string>('');
  const [loadingSendId, setLoadingSendId] = useState('');
  const [loadingSendPeppolId, setLoadingSendPeppolId] = useState('');

  const { data, isLoading: loading } = useQuery({
    queryKey: ['accounting-invoices', activeDepartmentId, params],
    queryFn: () => getInvoices(params),
  });

  const onSendInvoice = (invoice: IAccountingInvoice) => {
    setLoadingSendId(invoice.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
          invoice.customer_id == null ? '/external' : ''
        }/${invoice.id}/send`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('Invoice sent');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendId('');
      });
  };

  const onSendInvoiceToPeppol = (invoice: IAccountingInvoice) => {
    setLoadingSendPeppolId(invoice.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
          invoice.customer_id == null ? '/external' : ''
        }/${invoice.id}/send-peppol`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('Invoice queued for Peppol');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendPeppolId('');
      });
  };

  const onLinkToShyfterAccount = (e: React.MouseEvent<HTMLElement, MouseEvent>, invoiceId: string) => {
    e.stopPropagation();
    setInvoiceToLinkToAccount(invoiceId);
  };

  useEffect(() => {
    setColumns([
      {
        key: 'payment_reference',
        dataIndex: 'payment_reference',
        className: 'hidden',
      },
      {
        key: 'invoice_id',
        dataIndex: 'invoice_id',
        title: 'ID',
        render: (text: string, invoice: IAccountingInvoice) => {
          const invoiceIdContent = (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {invoice.peppol !== undefined && (
                <Tooltip
                  title={
                    invoice.peppol
                      ? t('SETTINGS.BILLING.INVOICES.PEPPOL_SENT_TOOLTIP')
                      : t('SETTINGS.BILLING.INVOICES.PEPPOL_ERROR_TOOLTIP')
                  }
                >
                  <Icon
                    icon={invoice.peppol ? 'circle-check' : 'circle-xmark'}
                    style={{
                      color: invoice.peppol ? colors.green : colors.red,
                      fontSize: '14px',
                    }}
                  />
                </Tooltip>
              )}
              <span>
                {text}
                {!invoice.customer_id ? ' (EXT)' : ''}
              </span>
            </span>
          );

          if (!invoice.created_by) {
            return invoiceIdContent;
          }
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {invoiceIdContent}
              <span style={{ fontSize: 11, color: colors.grey }}>{invoice.created_by}</span>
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
          if (!invoice.customer_id) {
            return (
              <Button
                type="ghost"
                style={{ cursor: 'default' }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                {invoice.company}
              </Button>
            );
          }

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
              {invoice.status == 'payment_due' && ` - ${moment().diff(moment(moment(invoice.due_date)), 'days')}d`}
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
        sorter: true,
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'date',
        dataIndex: 'date',
        title: 'Date',
        sorter: true,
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
              <Tooltip overlay="Send invoice">
                <Popconfirm
                  title="Are you sure you want to send this invoice to the customer?"
                  okText="Yes"
                  cancelText="No"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    onSendInvoice(invoice);
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                >
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    loading={loadingSendId == invoice.id}
                  >
                    <i className="icon-paper-plane-empty" />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Send to Peppol">
                <Popconfirm
                  title="Are you sure you want to send this invoice via Peppol?"
                  okText="Yes"
                  cancelText="No"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    onSendInvoiceToPeppol(invoice);
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                >
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    loading={loadingSendPeppolId == invoice.id}
                  >
                    <Icon icon={['fas', 'globe']} />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Edit invoice">
                <Button
                  type="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    history.push(
                      `/app/super-admin/accounting/invoices/${invoice.id}${
                        invoice.customer_id ? '' : '?external=true'
                      }`,
                    );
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
              {!invoice.customer_id && !invoice.account_id && (
                <Tooltip overlay="Link to a Shyfter account">
                  <Button type="ghost" onClick={(e) => onLinkToShyfterAccount(e, invoice.invoice_id)}>
                    <i className="icon-shuffle" />
                  </Button>
                </Tooltip>
              )}
            </div>
          );
        },
      },
    ]);
  }, []);

  return {
    loading,
    columns,
    invoices: data?.data || [],
    meta: data?.meta,
    invoiceToLinkToAccount,
    setInvoiceToLinkToAccount,
  };
};
