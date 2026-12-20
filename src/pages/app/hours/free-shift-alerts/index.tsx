import React, { useEffect, useState, useContext } from 'react';
import { Table, BackTop } from 'antd';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { useTranslation } from 'react-i18next';
import Axios from 'axios';
import Header from './components/Header';
import moment from 'moment';
import 'moment-timezone';
import { IMessage } from '@/types/message.model';
import { useFreeShiftAlertsTable } from './hooks';
import DrawerFreeShiftsAlert from '../../components/drawers/FreeShiftsAlert';
moment.tz.setDefault('Atlantic/Reykjavik');

const AppHoursFreeShiftAlertsPage: React.FC = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [activeMessage, setActiveMessage] = useState<IMessage | null>(null);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);
  const [newMessageCounter, setNewMessageCounter] = useState<number>(0);
  const { columns } = useFreeShiftAlertsTable((message) => setActiveMessage(message));

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingMessages(true);
    setMessages([]);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/messages`, {
      cancelToken: cancelTokenSource.token,
      params: {
        departmentId: activeDepartmentId,
        type: 'FREE_SHIFT_ALERT',
      },
    })
      .then(({ data }) => {
        setMessages(data);
        setLoadingMessages(false);
      })
      .catch((error) => {
        console.error(error);
        setLoadingMessages(false);
      });
    return () => {
      cancelTokenSource.cancel();
    };
  }, [activeDepartmentId, newMessageCounter]);

  const onNewMessage = () => {
    setNewMessageCounter(newMessageCounter + 1);
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header setActiveMessage={setActiveMessage} />
      <Table
        loading={loadingMessages}
        dataSource={messages}
        columns={columns}
        rowKey="id"
        onChange={() => {
          window.scrollTo(0, 0);
        }}
      />
      <DrawerFreeShiftsAlert
        message={activeMessage}
        visible={!!activeMessage}
        onClose={() => setActiveMessage(null)}
        onSave={onNewMessage}
      />
    </TableView>
  );
};

export default AppHoursFreeShiftAlertsPage;
