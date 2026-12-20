import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { Empty, Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import MessageDrawer from './components/MessageDrawer';
import { useGetMessages, useMessagesTable } from './hooks';
import { MessageSortBy, MessageSortDirection, MessageStatusFilter, V4Message } from './types';
moment.tz.setDefault('Atlantic/Reykjavik');

const PER_PAGE = 25;

const AppHoursMessagesPage: React.FC = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [activeMessage, setActiveMessage] = useState<V4Message | null>(null);
  const [page, setPage] = useState<number>(1);
  const [status, setStatus] = useState<MessageStatusFilter>(undefined);
  const sortBy: MessageSortBy = 'sent';
  const [sortDirection, setSortDirection] = useState<MessageSortDirection>('desc');
  const { columns } = useMessagesTable((message) => setActiveMessage(message), sortBy, sortDirection);

  const { messages, meta, loading, isForbidden } = useGetMessages({
    page,
    perPage: PER_PAGE,
    sortBy,
    sortDirection,
    status,
  });

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    setPage(1);
  }, [activeDepartmentId, status, sortDirection]);

  if (isForbidden) {
    return (
      <TableView>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={t('messages.no-permission')}
          style={{ marginTop: 80 }}
        />
      </TableView>
    );
  }

  return (
    <TableView>
      <Header status={status} onStatusChange={setStatus} setActiveMessage={setActiveMessage} />
      <Table
        loading={loading}
        dataSource={messages}
        columns={columns}
        rowKey="id"
        pagination={{ current: page, pageSize: PER_PAGE, total: meta?.total || 0, showSizeChanger: false }}
        onChange={(pagination, _filters, _sorter, extra) => {
          if (extra.action === 'sort') {
            setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
            setPage(1);
          } else {
            setPage(pagination.current || 1);
          }
          window.scrollTo(0, 0);
        }}
      />
      <MessageDrawer message={activeMessage} visible={!!activeMessage} onClose={() => setActiveMessage(null)} />
    </TableView>
  );
};

export default AppHoursMessagesPage;
