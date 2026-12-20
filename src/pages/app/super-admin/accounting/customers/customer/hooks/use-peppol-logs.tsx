import colors from '@/styles/colors';
import { IAccountingCreditNote, IAccountingInvoice, IPeppolLog } from '@/types/super-admin/accounting/index.model';
import { getContrast } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';

interface PeppolLogWithLink extends IPeppolLog {
  type: 'invoice' | 'credit_note';
  linkId: string;
  linkLabel: string;
}

export const usePeppolLogs = (
  customerInvoices: IAccountingInvoice[],
  customerCreditNotes: IAccountingCreditNote[],
) => {
  const history = useHistory();
  const [columns, setColumns] = useState<ColumnsType<PeppolLogWithLink>>([]);

  const allPeppolLogs = useMemo(() => {
    const logs: PeppolLogWithLink[] = [];

    // Add invoice logs
    customerInvoices.forEach((invoice) => {
      if (invoice.peppolLogs && invoice.peppolLogs.length > 0) {
        invoice.peppolLogs.forEach((log) => {
          logs.push({
            ...log,
            type: 'invoice' as const,
            linkId: invoice.id,
            linkLabel: invoice.invoice_id || invoice.id,
          });
        });
      }
    });

    // Add credit note logs
    customerCreditNotes.forEach((creditNote) => {
      if (creditNote.peppolLogs && creditNote.peppolLogs.length > 0) {
        creditNote.peppolLogs.forEach((log) => {
          logs.push({
            ...log,
            type: 'credit_note' as const,
            linkId: creditNote.id,
            linkLabel: creditNote.credit_note_id || creditNote.id,
          });
        });
      }
    });

    // Sort by created_at descending
    return logs.sort((a, b) => moment(b.created_at).unix() - moment(a.created_at).unix());
  }, [customerInvoices, customerCreditNotes]);

  useEffect(() => {
    setColumns([
      {
        key: 'type',
        dataIndex: 'type',
        title: 'Type',
        render: (_: string, log: PeppolLogWithLink) => {
          return (
            <a
              onClick={(e) => {
                e.stopPropagation();
                if (log.type === 'invoice') {
                  history.push(`/app/super-admin/accounting/invoices/${log.linkId}`);
                } else {
                  history.push(`/app/super-admin/accounting/credit-notes/${log.linkId}`);
                }
              }}
              style={{ cursor: 'pointer', textDecoration: 'underline' }}
            >
              {log.type === 'invoice' ? 'Facture' : 'Note de crédit'}
            </a>
          );
        },
      },
      {
        key: 'link',
        dataIndex: 'linkLabel',
        title: 'ID',
        render: (_: string, log: PeppolLogWithLink) => {
          return (
            <a
              onClick={(e) => {
                e.stopPropagation();
                if (log.type === 'invoice') {
                  history.push(`/app/super-admin/accounting/invoices/${log.linkId}`);
                } else {
                  history.push(`/app/super-admin/accounting/credit-notes/${log.linkId}`);
                }
              }}
              style={{ cursor: 'pointer', textDecoration: 'underline' }}
            >
              {log.linkLabel}
            </a>
          );
        },
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, log: PeppolLogWithLink) => {
          let background = colors.green;
          switch (log.status) {
            case 'error':
            case 'failed':
              background = colors.redDark;
              break;
            case 'pending':
            case 'processing':
              background = colors.orange;
              break;
            case 'success':
              background = colors.green;
              break;
            default:
              background = colors.grey;
              break;
          }
          return (
            <span
              className="badge-uppercase"
              style={{
                backgroundColor: background,
                color: getContrast(background),
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 'bold',
              }}
            >
              {log.status}
            </span>
          );
        },
      },
      {
        key: 'error_message',
        dataIndex: 'error_message',
        title: 'Message d\'erreur',
        render: (text: string | null) => {
          return text || '-';
        },
      },
      {
        key: 'log_path',
        dataIndex: 'log_path',
        title: 'Log',
        render: (text: string | null) => {
          if (!text) return '-';
          const url = text.startsWith('http') ? text : `${process.env.REACT_APP_API_URL}/${text}`;
          return (
            <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              Voir le log
            </a>
          );
        },
      },
      {
        key: 'xml_path',
        dataIndex: 'xml_path',
        title: 'XML',
        render: (text: string | null) => {
          if (!text) return '-';
          const url = text.startsWith('http') ? text : `${process.env.REACT_APP_API_URL}/${text}`;
          return (
            <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              Voir le XML
            </a>
          );
        },
      },
      {
        key: 'receipt_path',
        dataIndex: 'receipt_path',
        title: 'Reçu',
        render: (text: string | null) => {
          if (!text) return '-';
          const url = text.startsWith('http') ? text : `${process.env.REACT_APP_API_URL}/${text}`;
          return (
            <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              Voir le reçu
            </a>
          );
        },
      },
      {
        key: 'created_at',
        dataIndex: 'created_at',
        title: 'Envoyé le',
        sorter: (a: PeppolLogWithLink, b: PeppolLogWithLink) =>
          moment(a.created_at).unix() - moment(b.created_at).unix(),
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
    ]);
  }, []);

  return {
    columns,
    allPeppolLogs,
  };
};
