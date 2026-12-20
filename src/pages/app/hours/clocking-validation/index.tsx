import React, { useEffect, useState, useContext, useRef } from 'react';
import AppContext from '@/pages/app/context';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import 'moment-timezone';
import TableView from '@/layouts/TableView';
import { BackTop, message, Table } from 'antd';
import Header from './components/Header';
import { IUser } from '@/types/user.model';
import axios from 'axios';
import ModalUpdateClocking from './components/ModalUpdateClocking';
import ModalClockingToAttach from '../../reports/timesheets/default/ModalClockingToAttach';
import { useClockingValidation } from './hooks';
moment.tz.setDefault('Atlantic/Reykjavik');

const AppHoursClockingValidationPage: React.FC = () => {
  const {
    state: { activeDepartmentId, activeSection },
  } = useContext(AppContext);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [dataSource, setDataSource] = useState<IClockingValidation[]>([]);
  const [dataSourceCopy, setDataSourceCopy] = useState<IClockingValidation[]>([]);
  const refDataSource = useRef<any[]>(dataSource);
  refDataSource.current = dataSource;
  const [loadingDataSource, setLoadingDataSource] = useState<boolean>(false);
  const [selectedClocking, setSelectedClocking] = useState<IClockingValidation | null>(null);
  const [clockingToAttach, setClockingToAttach] = useState<string | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [onlyAnomalies, setOnlyAnomalies] = useState<boolean>(localStorage.getItem('only-anomalies') == 'true');
  const [counter, setCounter] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();
    setLoadingDataSource(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/clocking-validation`, {
        cancelToken: cancelTokenSource.token,
        params: {
          departmentId: activeDepartmentId,
          sectionId: activeSection ? activeSection : undefined,
        },
      })
      .then(({ data }) => {
        if (mounted) {
          if (onlyAnomalies) {
            setDataSource(data.filter((el: IClockingValidation) => !el.shift));
          } else {
            setDataSource(data);
          }
          setDataSourceCopy(data);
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
  }, [activeDepartmentId, counter, activeSection]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, dataSource]);

  const onRow = (clocking: IClockingValidation) => {
    return {
      onClick: () => {
        setSelectedClocking(clocking);
      },
    };
  };

  const rowSelection = {
    onChange: (selectedRowKeys: React.Key[], selectedRows: IClockingValidation[]) => {
      setSelectedRowKeys(selectedRows.map((x) => x.id));
    },
  };

  const onValidate = (clockingIds: string[]) => {
    return axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/operations/clocking-validation`,
        {
          clockingIds,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then((response) => {
        message.info(response.data.message);
        removeClockingFromDataSource(clockingIds);
        return response;
      });
  };

  const onCopyFromShift = (clockingId: string) => {
    return axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/operations/clocking-validation/${clockingId}`,
        {
          copyFromShift: true,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then((response) => {
        message.info(response.data.message);
        removeClockingFromDataSource([clockingId]);
        return response;
      });
  };

  const onModify = (clockingId: string, values: any) => {
    return axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/operations/clocking-validation/${clockingId}`,
        {
          ...values,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then((response) => {
        message.info(response.data.message);
        removeClockingFromDataSource([clockingId]);
        return response;
      });
  };

  const onDelete = (clockingId: string) => {
    return axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/operations/clocking-validation/${clockingId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then((response) => {
        message.info(response.data.message);
        removeClockingFromDataSource([clockingId]);
        return response;
      });
  };

  const removeClockingFromDataSource = (clockingIds: string[]) => {
    const dataSource = [...refDataSource.current.filter((x) => !clockingIds.includes(x.id))];
    setDataSource(dataSource);
    setDataSourceCopy(dataSource);
  };

  const onOnlyAnomalies = () => {
    setOnlyAnomalies(!onlyAnomalies);
    if (!onlyAnomalies) {
      setDataSource([...refDataSource.current.filter((el) => !el.shift)]);
      localStorage.setItem('only-anomalies', 'true');
    } else {
      setDataSource(dataSourceCopy);
      localStorage.removeItem('only-anomalies');
    }
  };

  const { columns } = useClockingValidation(
    onValidate,
    onCopyFromShift,
    onDelete,
    setClockingToAttach,
    setSelectedClocking,
  );

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header
        selectedRowKeys={selectedRowKeys}
        handleValidate={onValidate}
        onlyAnomalies={onlyAnomalies}
        setOnlyAnomalies={onOnlyAnomalies}
      />
      <Table
        loading={loadingDataSource}
        dataSource={dataSource}
        columns={columns}
        pagination={false}
        onRow={onRow}
        rowClassName="row-clickable"
        rowSelection={{
          type: 'checkbox',
          ...rowSelection,
        }}
        rowKey={(record) => record.id}
      />
      <ModalUpdateClocking
        clocking={selectedClocking}
        onClose={() => setSelectedClocking(null)}
        onAfterSaved={() => {}}
        handleCopyFromShift={onCopyFromShift}
        handleModify={onModify}
      />
      <ModalClockingToAttach
        departmentId={activeDepartmentId}
        clockingId={clockingToAttach}
        onSave={() => {
          setCounter(counter + 1);
        }}
        onClose={() => {
          setClockingToAttach(null);
        }}
      />
    </TableView>
  );
};

export default AppHoursClockingValidationPage;

export interface IClockingValidation {
  id: string;
  user: IUser;
  start: number;
  end: number;
  breaks: number;
  shift?: {
    start: number;
    end: number;
    breaks: number;
  };
  contract?: number;
  comment: string | null;
}
