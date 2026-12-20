import React, { useEffect, useState } from 'react';
import { BackTop, Table } from 'antd';
import Icon from '@/components/icon/Icon';
import { usePusher } from '@/components/PusherProvider';
import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import { client } from '@/ReactQueryProvider';
import DrawerAudits from './components/DrawerAudits';
import Header from './components/Header';
import ModalLinkToUser from './components/ModalLinkToUser';
import ModalUpdateEmail from './components/ModalUpdateEmail';
import { useColumns, usePendingRegistrations } from './hooks';
import { V4PendingRegistration } from './types';

const AppTeamPendingRegistrationsPage: React.FC = () => {
  const { activeDepartmentId } = useAppState();
  const pusher = usePusher();

  const [filter, setFilter] = useState<string>('PENDING');
  const [userRecordId, setUserRecordId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState<number>(1);
  const [emailRegistration, setEmailRegistration] = useState<V4PendingRegistration | null>(null);
  const [linkRegistration, setLinkRegistration] = useState<V4PendingRegistration | null>(null);
  const [auditsRegistration, setAuditsRegistration] = useState<V4PendingRegistration | null>(null);

  const { registrations, loading, total, perPage } = usePendingRegistrations({
    type: filter === 'COMPLETED' ? 'completed' : filter === 'DELETED' ? 'deleted' : undefined,
    recordId: userRecordId,
    page,
  });

  useEffect(() => {
    setPage(1);
  }, [filter, userRecordId]);

  useEffect(() => {
    if (!pusher || !activeDepartmentId) {
      return;
    }
    const channel = pusher.channel(`private-department-${activeDepartmentId}`);
    const refresh = () => {
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    };
    channel?.bind('refresh_pending_registrations', refresh);
    return () => {
      channel?.unbind('refresh_pending_registrations', refresh);
    };
  }, [pusher, activeDepartmentId]);

  const { columns } = useColumns({
    filter,
    onSetEmail: setEmailRegistration,
    onLinkToUser: setLinkRegistration,
    onShowAudits: setAuditsRegistration,
  });

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <Icon icon={['fas', 'arrow-up']} />
      </BackTop>
      <Header
        onChange={setFilter}
        disabled={loading}
        filter={filter}
        userRecordId={userRecordId}
        onUserChange={setUserRecordId}
      />
      <Table
        loading={loading}
        dataSource={registrations}
        columns={columns}
        rowKey="registration_id"
        pagination={{
          position: ['bottomCenter', 'bottomCenter'],
          hideOnSinglePage: true,
          current: page,
          pageSize: perPage,
          total,
          showSizeChanger: false,
          onChange: setPage,
        }}
      />
      {emailRegistration && (
        <ModalUpdateEmail registration={emailRegistration} visible onClose={() => setEmailRegistration(null)} />
      )}
      {linkRegistration && (
        <ModalLinkToUser registration={linkRegistration} visible onClose={() => setLinkRegistration(null)} />
      )}
      <DrawerAudits registration={auditsRegistration} onClose={() => setAuditsRegistration(null)} />
    </TableView>
  );
};

export default AppTeamPendingRegistrationsPage;
