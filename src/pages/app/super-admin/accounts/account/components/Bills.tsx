import TableView from '@/layouts/TableView';
import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { IInvoice } from '@/types/invoice.model';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, message, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const Bills: React.FC<Props> = ({ className }) => {
  const { departmentId } = useParams();
  const [invoices, setInvoices] = useState<IInvoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.locale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n]);

  useEffect(() => {
    setInvoices([]);
    setLoadingInvoices(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/billing/invoices`, {
      params: {
        departmentId,
      },
    })
      .then((response) => {
        setInvoices(response.data);
        setLoadingInvoices(false);
      })
      .catch((error) => {
        console.log(error);
        message.error(t('SETTINGS.BILLING.BILLS.MESSAGE_ERROR_LOADING'));
        setLoadingInvoices(false);
      });
  }, [departmentId]);

  const columns = [
    {
      title: 'Facture',
      dataIndex: 'invoice_id',
      key: 'invoice_id',
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      // eslint-disable-next-line react/display-name
      render: (text: string, record: IInvoice) => {
        return <span>{moment(record.date).format('L')}</span>;
      },
    },
    {
      title: 'Montant TVAC',
      dataIndex: 'total',
      key: 'total',
      sorter: (a: IInvoice, b: IInvoice) => b.total - a.total,
      // eslint-disable-next-line react/display-name
      render: (text: string, record: IInvoice) => {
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
      render: (text: string, record: IInvoice) => {
        return (
          <Tag
            size="large"
            color={'white'}
            name={record.status.toUpperCase()}
            background={record.status === 'paid' ? colors.green : colors.red}
          />
        );
      },
    },
    {
      title: 'Document',
      key: 'document',
      // eslint-disable-next-line react/display-name
      render: (text: string, record: IInvoice) => {
        return (
          <Button
            size="middle"
            loading={isLoading}
            icon={<DownloadOutlined />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.open(record.invoice_pdf, '_blank');
            }}
          >
            {t('GLOBAL.DOWNLOAD')}
          </Button>
        );
      },
    },
  ];

  return (
    <div className={`${className} card-shadow`}>
      <h3>Facturation</h3>
      <TableView>
        <Table
          showHeader={false}
          loading={loadingInvoices}
          dataSource={invoices}
          columns={columns}
          rowKey="id"
          pagination={false}
        />
      </TableView>
    </div>
  );
};

export default styled(Bills)`
  display: block;
  max-height: 325px;
  overflow-y: auto;
  overflow-x: hidden;
`;
