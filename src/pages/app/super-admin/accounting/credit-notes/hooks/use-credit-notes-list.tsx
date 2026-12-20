import AppContext from '@/pages/app/context';
import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { IAccountingCreditNote } from '@/types/super-admin/accounting/index.model';
import { formatPrice, getContrast, handleError } from '@/utils';
import { Button, message, Popconfirm, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GetCreditNotesParams, getCreditNotes } from '../api';

export const useCreditNotesList = (params: GetCreditNotesParams) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [columns, setColumns] = useState<ColumnsType<IAccountingCreditNote>>([]);
  const [loadingSendId, setLoadingSendId] = useState('');
  const [loadingSendPeppolId, setLoadingSendPeppolId] = useState('');

  const { data, isLoading: loading } = useQuery({
    queryKey: ['accounting-credit-notes', activeDepartmentId, params],
    queryFn: () => getCreditNotes(params),
  });

  const onSendCreditNote = (creditNote: IAccountingCreditNote) => {
    setLoadingSendId(creditNote.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNote.id}/send`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('Credit note sent');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendId('');
      });
  };

  const onSendCreditNoteToPeppol = (creditNote: IAccountingCreditNote) => {
    setLoadingSendPeppolId(creditNote.id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNote.id}/send-peppol`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('Credit note queued for Peppol');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSendPeppolId('');
      });
  };

  useEffect(() => {
    setColumns([
      {
        key: 'credit_note_id',
        dataIndex: 'credit_note_id',
        title: 'ID',
        width: 150,
        render: (text: string, creditNote: IAccountingCreditNote) => {
          return (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {creditNote.peppol !== undefined && (
                <Tooltip
                  title={
                    creditNote.peppol
                      ? t('SETTINGS.BILLING.CREDIT_NOTES.PEPPOL_SENT_TOOLTIP')
                      : t('SETTINGS.BILLING.CREDIT_NOTES.PEPPOL_ERROR_TOOLTIP')
                  }
                >
                  <Icon
                    icon={creditNote.peppol ? 'circle-check' : 'circle-xmark'}
                    style={{
                      color: creditNote.peppol ? colors.green : colors.red,
                      fontSize: '14px',
                    }}
                  />
                </Tooltip>
              )}
              <span>{text}</span>
            </span>
          );
        },
      },
      {
        key: 'account',
        dataIndex: 'account',
        title: 'Customer',
        render: (_: string, creditNote: IAccountingCreditNote) => {
          if (!creditNote.company) return;
          return (
            <Tooltip overlay={<span>{creditNote.company}</span>}>
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  history.push(`/app/super-admin/accounting/customers/${creditNote.customer_id}`);
                }}
                type="ghost"
              >
                {creditNote.company}
              </Button>
            </Tooltip>
          );
        },
        ellipsis: true,
        width: 250,
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, creditNote: IAccountingCreditNote) => {
          let background = colors.green;
          switch (creditNote.status) {
            case 'refund_due':
              background = colors.redDark;
              break;
            case 'voided':
              background = colors.lightBlack;
              break;
            case 'adjusted':
              background = colors.orange;
              break;
          }
          return (
            <span className="badge-uppercase" style={{ backgroundColor: background, color: getContrast(background) }}>
              {creditNote.status}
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
        key: 'created_at',
        dataIndex: 'created_at',
        title: 'Created at',
        sorter: true,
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
        render: (_: string, creditNote: IAccountingCreditNote) => {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Tooltip overlay="Send credit note">
                <Popconfirm
                  title="Are you sure you want to send this credit note to the customer?"
                  okText="Yes"
                  cancelText="No"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    onSendCreditNote(creditNote);
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                >
                  <Button type="ghost" onClick={(e) => e.stopPropagation()} loading={loadingSendId == creditNote.id}>
                    <i className="icon-paper-plane-empty" />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Send to Peppol">
                <Popconfirm
                  title="Are you sure you want to send this credit note via Peppol?"
                  okText="Yes"
                  cancelText="No"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    onSendCreditNoteToPeppol(creditNote);
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                >
                  <Button
                    type="ghost"
                    onClick={(e) => e.stopPropagation()}
                    loading={loadingSendPeppolId == creditNote.id}
                  >
                    <Icon icon={['fas', 'globe']} />
                  </Button>
                </Popconfirm>
              </Tooltip>
              <Tooltip overlay="Edit credit note">
                <Button
                  type="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    history.push(`/app/super-admin/accounting/credit-notes/${creditNote.id}`);
                  }}
                >
                  <i className="icon-edit" />
                </Button>
              </Tooltip>
              {creditNote.credit_note_pdf && (
                <Tooltip overlay="Download credit note">
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(creditNote.credit_note_pdf!, '_blank');
                    }}
                  >
                    <i className="icon-download" />
                  </Button>
                </Tooltip>
              )}
              {creditNote.invoice_id && (
                <Tooltip overlay="View linked invoice">
                  <Button
                    type="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      history.push(`/app/super-admin/accounting/invoices/${creditNote.invoice_id}`);
                    }}
                  >
                    <i className="icon-shuffle" />
                  </Button>
                </Tooltip>
              )}
            </div>
          );
        },
      },
    ]);
  }, [loadingSendId, loadingSendPeppolId]);

  return {
    loading,
    columns,
    creditNotes: data?.data || [],
    meta: data?.meta,
  };
};
