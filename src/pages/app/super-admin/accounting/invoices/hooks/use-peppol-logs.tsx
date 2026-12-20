import colors from '@/styles/colors';
import { IPeppolLog } from '@/types/super-admin/accounting/index.model';
import { getContrast } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import React, { useEffect, useState } from 'react';

export const usePeppolLogs = () => {
  const [columns, setColumns] = useState<ColumnsType<IPeppolLog>>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, log: IPeppolLog) => {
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
            <a href={url} target="_blank" rel="noopener noreferrer">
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
            <a href={url} target="_blank" rel="noopener noreferrer">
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
            <a href={url} target="_blank" rel="noopener noreferrer">
              Voir le reçu
            </a>
          );
        },
      },
      {
        key: 'created_at',
        dataIndex: 'created_at',
        title: 'Envoyé le',
        sorter: (a: IPeppolLog, b: IPeppolLog) => moment(a.created_at).unix() - moment(b.created_at).unix(),
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
    ]);
  }, []);

  return {
    columns,
  };
};
