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
import { useHistory, useParams } from 'react-router-dom';

export const useInvoices = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { customerId }: any = useParams();
  const history = useHistory();

  const [columns, setColumns] = useState<ColumnsType<IAccountingInvoice>>([]);
  const [loadingCustomerInvoices, setLoadingCustomerInvoices] = useState(false);
  const [customerInvoices, setCustomerInvoices] = useState<IAccountingInvoice[]>([]);

  const [loadingSendId, setLoadingSendId] = useState('');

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
      .then(({ data }) => {
        message.success('Invoice sent');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendId('');
      });
  };

  useEffect(() => {
    setColumns([
      {
        key: 'invoice_id',
        dataIndex: 'invoice_id',
        title: 'ID',
        render: (text: string, invoice: IAccountingInvoice) => {
          return (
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
              {text}
            </span>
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
            <span className="badge-uppercase" style={{ backgroundColor: background, color: getContrast(background) }}>
              {invoice.status}
            </span>
          );
        },
      },
      {
        key: 'total',
        dataIndex: 'total',
        title: 'Total',
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'created_at',
        dataIndex: 'created_at',
        title: 'Created at',
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
      {
        key: 'updated_at',
        dataIndex: 'updated_at',
        title: 'Updated at',
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
      {
        key: 'actions',
        dataIndex: 'actions',
        title: 'Actions',
        width: 250,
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
                  <Button type="ghost" onClick={(e) => e.stopPropagation()} loading={loadingSendId == invoice.id}>
                    <i className="icon-paper-plane-empty" />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Edit invoice">
                <Button
                  type="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    history.push(`/app/super-admin/accounting/invoices/${invoice.id}`);
                  }}
                >
                  <i className="icon-edit" />
                </Button>
              </Tooltip>
              {invoice.invoice_pdf && (
                <Tooltip overlay="Download invoice">
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(invoice.invoice_pdf!, '_blank');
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
    getCustomerInvoices();
  }, []);

  const getCustomerInvoices = () => {
    if (!customerId) return;
    setLoadingCustomerInvoices(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerId}/invoices`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setCustomerInvoices(data.invoices);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCustomerInvoices(false);
      });
  };

  return {
    columns,
    loadingCustomerInvoices,
    customerInvoices,
  };
};
