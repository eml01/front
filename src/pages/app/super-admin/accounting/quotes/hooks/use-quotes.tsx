import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingQuote, IAccountingQuoteFilters } from '@/types/super-admin/accounting/index.model';
import { formatPrice, getContrast, handleError, SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS } from '@/utils';
import { Button, message, Popconfirm, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useQuotes = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);

  const [dates, setDates] = useState<[Moment, Moment]>([
    moment().set({ year: 2018 }).startOf('year'),
    moment().endOf('month'),
  ]);
  const [filters, setFilters] = useState<IAccountingQuoteFilters>({
    search: '',
  });

  const [quotes, setQuotes] = useState<IAccountingQuote[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState<boolean>(false);
  const [columns, setColumns] = useState<ColumnsType<IAccountingQuote>>([]);

  const [loadingCreateInvoiceQuoteId, setLoadingCreateInvoiceQuoteId] = useState<string>('');
  const [loadingSwitchStatusQuoteId, setLoadingSwitchStatusQuoteId] = useState<string>('');
  const [loadingSendQuoteId, setLoadingSendQuoteId] = useState<string>('');
  const [loadingDeleteQuoteId, setLoadingDeleteQuoteId] = useState<string>('');

  const onCopyLink = (e: React.MouseEvent<HTMLElement, MouseEvent>, quote: IAccountingQuote) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${process.env.REACT_APP_APP_URL}/quotes/${quote.hash}`);
    message.success('Quote link copied to clipboard');
  };

  const onCreateInvoice = (e: React.MouseEvent<HTMLElement, MouseEvent> | undefined, quote: IAccountingQuote) => {
    e?.stopPropagation();
    setLoadingCreateInvoiceQuoteId(quote.id);
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quote.id}/invoice`)
      .then(({ data }) => {
        setQuotes(quotes.map((quote) => (quote.id == data.quote.id ? { ...quote, ...data.quote } : quote)));
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingCreateInvoiceQuoteId('');
      });
  };

  const onSwitchStatus = (e: React.MouseEvent<HTMLElement, MouseEvent> | undefined, quote: IAccountingQuote) => {
    e?.stopPropagation();
    setLoadingSwitchStatusQuoteId(quote.id);
    const newStatus = quote.status == 'paid' ? 'unpaid' : 'paid';
    axios
      .patch(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quote.id}/status`, {
        status: newStatus,
      })
      .then(({ data }) => {
        setQuotes(quotes.map((quote) => (quote.id == data.quote.id ? { ...quote, status: newStatus } : quote)));
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSwitchStatusQuoteId('');
      });
  };

  const onSendQuote = (e: React.MouseEvent<HTMLElement, MouseEvent> | undefined, quote: IAccountingQuote) => {
    e?.stopPropagation();
    setLoadingSendQuoteId(quote.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quote.id}/send`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success('Quote has been sent');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendQuoteId('');
      });
  };

  const onDeleteQuote = (e: React.MouseEvent<HTMLElement, MouseEvent> | undefined, quote: IAccountingQuote) => {
    e?.stopPropagation();
    setLoadingDeleteQuoteId(quote.id);
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quote.id}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        message.success('Quote has been deleted');
        setQuotes(quotes.filter((q) => q.id !== quote.id));
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingDeleteQuoteId('');
      });
  };

  useEffect(() => {
    if (loadingQuotes) return;

    setColumns([
      {
        key: 'payment_reference',
        dataIndex: 'payment_reference',
        title: 'Reference',
      },
      {
        key: 'quote_id',
        dataIndex: 'quote_id',
        className: 'hidden',
      },
      {
        key: 'company',
        dataIndex: 'company',
        title: 'Company',
        render: (text: string, quote: IAccountingQuote) => {
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>{quote.company}</span>
              <span style={{ fontSize: 11, color: colors.grey }}>
                {quote.first_name} {quote.last_name}
              </span>
            </div>
          );
        },
      },
      {
        key: 'vat',
        dataIndex: 'vat',
        title: 'VAT',
        render: (text: string, quote: IAccountingQuote) => {
          return `${quote.country}${quote.vat}${quote.na ? ' (NA)' : ''}`;
        },
      },
      {
        key: 'total',
        dataIndex: 'total',
        title: 'Total',
        sorter: (a: IAccountingQuote, b: IAccountingQuote) => a.total - b.total,
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'views',
        dataIndex: 'views',
        title: 'Views',
        sorter: (a: IAccountingQuote, b: IAccountingQuote) => a.views - b.views,
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, quote: IAccountingQuote) => {
          let background = colors.green;
          if (quote.status == 'unpaid') {
            background = colors.red;
          }
          return (
            <span
              className="badge-uppercase"
              style={{
                backgroundColor: background,
                color: getContrast(background),
              }}
            >
              {quote.status}
            </span>
          );
        },
      },
      {
        key: 'date',
        dataIndex: 'date',
        title: 'Date',
        sorter: (a: IAccountingQuote, b: IAccountingQuote) => moment(a.date).unix() - moment(b.date).unix(),
        render: (text: string) => {
          return moment(text).format('L');
        },
      },
      {
        key: 'created_by',
        dataIndex: 'created_by',
        title: 'Created by',
      },
      {
        title: 'Actions',
        render: (text: string, quote: IAccountingQuote) => {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Tooltip overlay="Copy link">
                <Button type="ghost" onClick={(e) => onCopyLink(e, quote)}>
                  <i className="icon-link" />
                </Button>
              </Tooltip>
              <Tooltip overlay="Send quote">
                <Popconfirm
                  title={t('GLOBAL.ARE_YOU_SURE?')}
                  okText={t('GLOBAL.YES')}
                  cancelText={t('GLOBAL.NO')}
                  onConfirm={(e) => onSendQuote(e, quote)}
                >
                  <Button type="ghost" loading={loadingSendQuoteId == quote.id} onClick={(e) => e.stopPropagation()}>
                    <i className="icon-paper-plane-empty" />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Preview">
                <Button
                  type="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(quote.pdf, '_blank');
                  }}
                >
                  <i className="icon-download" />
                </Button>
              </Tooltip>
              {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && !impersonate && (
                <Tooltip overlay={quote.status == 'paid' ? 'Mark as unpaid' : 'Mark as paid'}>
                  <Popconfirm
                    title={t('GLOBAL.ARE_YOU_SURE?')}
                    okText={t('GLOBAL.YES')}
                    cancelText={t('GLOBAL.NO')}
                    onConfirm={(e) => onSwitchStatus(e, quote)}
                  >
                    <Button
                      type="ghost"
                      onClick={(e) => e.stopPropagation()}
                      loading={loadingSwitchStatusQuoteId == quote.id}
                    >
                      <i className={quote.status == 'paid' ? 'icon-cancel' : 'icon-ok'} />
                    </Button>
                  </Popconfirm>
                </Tooltip>
              )}
              {SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email) && !impersonate && (
                <Tooltip
                  overlay={
                    quote.invoice_id ? `An invoice has already been created (${quote.invoice_id})` : 'Create invoice'
                  }
                >
                  <Popconfirm
                    title={t('GLOBAL.ARE_YOU_SURE?')}
                    okText={t('GLOBAL.YES')}
                    cancelText={t('GLOBAL.NO')}
                    onConfirm={(e) => onCreateInvoice(e, quote)}
                  >
                    <Button
                      type="ghost"
                      loading={loadingCreateInvoiceQuoteId == quote.id}
                      disabled={!!quote.invoice_id}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <i className="icon-arrows-cw" />
                    </Button>
                  </Popconfirm>
                </Tooltip>
              )}
              <Tooltip overlay="Delete this quote">
                <Popconfirm
                  title={t('GLOBAL.ARE_YOU_SURE?')}
                  okText={t('GLOBAL.YES')}
                  cancelText={t('GLOBAL.NO')}
                  onConfirm={(e) => onDeleteQuote(e, quote)}
                >
                  <Button
                    type="ghost"
                    onClick={(e) => e.stopPropagation()}
                    loading={loadingDeleteQuoteId == quote.id}
                    disabled={!!quote.invoice_id}
                    danger
                  >
                    <i className="icon-trash-empty" />
                  </Button>
                </Popconfirm>
              </Tooltip>
            </div>
          );
        },
      },
    ]);
  }, [
    quotes,
    loadingQuotes,
    loadingCreateInvoiceQuoteId,
    loadingSwitchStatusQuoteId,
    loadingDeleteQuoteId,
    loadingSendQuoteId,
    userDetails,
    impersonate,
  ]);

  useEffect(() => {
    getQuotes();
  }, [dates]);

  const getQuotes = () => {
    setLoadingQuotes(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes`, {
        params: {
          departmentId: activeDepartmentId,
          start: dates[0] ? dates[0].format('YYYY-MM-DD') : undefined,
          end: dates[1] ? dates[1].format('YYYY-MM-DD') : undefined,
        },
      })
      .then(({ data }) => {
        setQuotes(data.quotes);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingQuotes(false);
      });
  };

  return {
    loadingQuotes,
    columns,
    quotes,
    dates,
    setDates,
    filters,
    setFilters,
  };
};
