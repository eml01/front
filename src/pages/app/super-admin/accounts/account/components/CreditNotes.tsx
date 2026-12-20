import TableView from '@/layouts/TableView';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { ICreditNote } from '@/types/invoice.model';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, message, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

const CreditNotes: React.FC = () => {
  const { departmentId } = useParams();
  const [creditNotes, setCreditNotes] = useState<ICreditNote[]>([]);
  const [loadingCreditNotes, setLoadingCreditNotes] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { i18n, t } = useTranslation(undefined, { useSuspense: false });

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.locale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n]);

  useEffect(() => {
    setCreditNotes([]);
    setLoadingCreditNotes(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/billing/creditnotes`, {
      params: {
        departmentId,
      },
    })
      .then((response) => {
        setCreditNotes(response.data);
        setLoadingCreditNotes(false);
      })
      .catch((error) => {
        console.log(error);
        message.error(`Erreur lors de la récupération des notes de crédit`);
        setLoadingCreditNotes(false);
      });
  }, [departmentId]);

  const columns = [
    {
      title: 'Note de crédit',
      dataIndex: 'id',
      key: 'id',
      sorter: (a: any, b: any) => a.id.localeCompare(b.id),
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      // eslint-disable-next-line react/display-name
      render: (text: string, record: ICreditNote) => {
        return <span>{moment(record.date).format('L')}</span>;
      },
    },
    {
      title: 'Montant TVAC',
      dataIndex: 'total',
      key: 'total',
      sorter: (a: ICreditNote, b: ICreditNote) => b.total - a.total,
      // eslint-disable-next-line react/display-name
      render: (text: string, record: ICreditNote) => {
        return (
          <span>
            {new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'EUR' }).format(record.total / 100)}
          </span>
        );
      },
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      sorter: (a: any, b: any) => a.status.localeCompare(b.status),
      // eslint-disable-next-line react/display-name
      render: (text: string, record: ICreditNote) => {
        return (
          <Tag
            size="large"
            color={'white'}
            name={record.status.toUpperCase()}
            background={record.status === 'adjusted' ? colors.green : colors.red}
          />
        );
      },
    },
    {
      title: 'Document',
      key: 'document',
      // eslint-disable-next-line react/display-name
      render: (text: string, record: ICreditNote) => {
        return (
          <Button
            loading={isLoading}
            size="middle"
            icon={<DownloadOutlined />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.open(record.credit_note_pdf, '_blank');
            }}
          >
            {t('GLOBAL.DOWNLOAD')}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="card-shadow">
      <h3>Notes de crédits</h3>
      <TableView>
        <Table
          showHeader={false}
          loading={loadingCreditNotes}
          dataSource={creditNotes}
          columns={columns}
          rowKey="id"
          pagination={false}
        />
      </TableView>
    </div>
  );
};

export default styled(CreditNotes)`
  display: block;
  max-height: 325px;
  overflow-y: auto;
  overflow-x: hidden;
`;
