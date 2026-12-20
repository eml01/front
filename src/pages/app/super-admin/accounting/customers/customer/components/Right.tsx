import AppContext from '@/pages/app/context';
import { IAccountingCreditNote, IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { Table, Tabs } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { useCreditNotes } from '../hooks/use-credit-notes';
import { useEmails } from '../hooks/use-emails';
import { useEvents } from '../hooks/use-events';
import { useInvoices } from '../hooks/use-invoices';
import { useLogs } from '../hooks/use-logs';
import { usePeppolLogs } from '../hooks/use-peppol-logs';
import LogsTimeline from './LogsTimeline';

interface Props {
  className?: string;
}

const Right: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  const { columns: invoicesColumns, customerInvoices, loadingCustomerInvoices } = useInvoices();
  const { columns: eventsColumns, customerEvents, loadingCustomerEvents } = useEvents();
  const { columns: emailsColumns, customerEmails, loadingCustomerEmails } = useEmails();
  const { customerLogs, loadingCustomerLogs, totalLogs, currentPage, onPageChange } = useLogs();
  const { columns: creditNotesColumns, customerCreditNotes, loadingCustomerCreditNotes } = useCreditNotes();
  const { columns: peppolLogsColumns, allPeppolLogs } = usePeppolLogs(customerInvoices, customerCreditNotes);

  const onInvoiceRow = (invoice: IAccountingInvoice) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/invoices/${invoice.id}`),
    };
  };

  const onCreditNoteRow = (creditNote: IAccountingCreditNote) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/credit-notes/${creditNote.id}`),
    };
  };

  return (
    <div className={className}>
      <Tabs defaultActiveKey="invoices" type="card" size="large">
        <Tabs.TabPane tab="Invoices" key="invoices">
          <Table
            columns={invoicesColumns}
            loading={loadingCustomerInvoices}
            dataSource={customerInvoices}
            pagination={{ pageSize: 25 }}
            rowKey="id"
            onRow={onInvoiceRow}
            className="row-clickable"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="Credit notes" key="credit-notes">
          <Table
            columns={creditNotesColumns}
            loading={loadingCustomerCreditNotes}
            dataSource={customerCreditNotes}
            pagination={{ pageSize: 25 }}
            rowKey="id"
            onRow={onCreditNoteRow}
            className="row-clickable"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="Emails" key="emails">
          <Table
            columns={emailsColumns}
            loading={loadingCustomerEmails}
            dataSource={customerEmails}
            pagination={{ pageSize: 25 }}
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="Events" key="events">
          <Table
            columns={eventsColumns}
            loading={loadingCustomerEvents}
            dataSource={customerEvents}
            pagination={{ pageSize: 25 }}
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="Activity" key="logs">
          <LogsTimeline logs={customerLogs} loading={loadingCustomerLogs} total={totalLogs} currentPage={currentPage} onPageChange={onPageChange} />
        </Tabs.TabPane>
        <Tabs.TabPane tab="Peppol" key="peppol">
          <Table
            columns={peppolLogsColumns}
            dataSource={allPeppolLogs}
            pagination={{ pageSize: 25 }}
            rowKey={(record) => `${record.type}-${record.linkId}-${record.id}`}
          />
        </Tabs.TabPane>
      </Tabs>
    </div>
  );
};

export default styled(Right)`
  .ant-collapse-header {
    display: flex !important;
    align-items: center !important;
  }
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
    }
  }
`;
