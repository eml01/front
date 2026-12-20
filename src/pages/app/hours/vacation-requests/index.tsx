import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { IUser } from '@/types/user.model';
import { BackTop, Table, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import ModalDetail from './components/ModalDetail';
import { useVacationRequestTable } from './hooks';
moment.tz.setDefault('Atlantic/Reykjavik');

export interface IVacationRequest {
  id: string;
  user: IUser;
  manager?: Pick<IUser, 'recordId' | 'displayName' | 'picture' | 'initials'> | null;
  managerDecision?: string | null;
  start: number;
  end: number;
  created: number;
  dayoffType: {
    id: '1';
    name: 'Vacances';
  };
  fullDay: boolean;
  files: string[];
  currentShifts: { id: string; start: number; end: number }[];
  status: string;
  admin_id?: string | null;
  comment?: string | null;
  userComment?: string | null;
}

interface Props {
  userRecordId?: string;
}

const AppHoursVacationRequestsPage: React.FC<Props> = ({ userRecordId }) => {
  const {
    state: { activeDepartmentId, activeSection },
  } = useContext(AppContext);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [userSearch, setUserSearch] = useState('');
  const [dataSource, setDataSource] = useState<IVacationRequest[]>([]);
  const [filteredDataSource, setFilteredDataSource] = useState<IVacationRequest[]>([]);
  const refDataSource = useRef<any[]>(dataSource);
  refDataSource.current = dataSource;
  const [loadingDataSource, setLoadingDataSource] = useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] = useState<IVacationRequest | null>(null);
  const { columns } = useVacationRequestTable(
    userRecordId,
    (selectRequest) => setSelectedRequest(selectRequest),
    statusFilter,
  );

  useEffect(() => {
    if (dataSource) {
      setFilteredDataSource(
        dataSource.filter((d) => (d?.user?.displayName || '').toLowerCase().includes(userSearch.toLowerCase())),
      );
    }
  }, [userSearch, dataSource]);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();
    setLoadingDataSource(true);

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/vacation-requests`, {
        cancelToken: cancelTokenSource.token,
        params: {
          departmentId: activeDepartmentId,
          userRecordId,
          sectionId: activeSection,
          status: statusFilter,
        },
      })
      .then(({ data }) => {
        if (mounted) {
          setDataSource(data);
          setLoadingDataSource(false);
        }
      })
      .catch((error) => {
        if (axios.isCancel(error)) {
          message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
          console.error(error);
        }
        if (mounted) {
          setLoadingDataSource(false);
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [activeDepartmentId, statusFilter, activeSection, userRecordId]);

  useEffect(() => {
    // moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, dataSource, userRecordId]);

  const onChangeStatus = (id: string, status: string, params?: any) => {
    return axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/vacation-requests/${id}`,
        {
          status,
          ...params,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        const dataSource = [...refDataSource.current];
        const index = dataSource.findIndex((x) => x.id === id);
        if (~index) {
          dataSource.splice(index, 1);
        }
        setDataSource(dataSource);
      })
      .catch(() => {
        message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
      });
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        userRecordId={userRecordId}
        userSearch={userSearch}
        onUserSearchChange={(value) => setUserSearch(value)}
      />
      <Table
        loading={loadingDataSource}
        dataSource={filteredDataSource}
        columns={columns}
        rowKey="id"
        pagination={false}
      />
      <ModalDetail request={selectedRequest} onClose={() => setSelectedRequest(null)} onChangeStatus={onChangeStatus} />
    </TableView>
  );
};

export default AppHoursVacationRequestsPage;
