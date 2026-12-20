import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { IAttribut } from '@/types/attribut.model';
import { ISection } from '@/types/section.model';
import { ISkill } from '@/types/skill.model';
import { BackTop, Modal, Table, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import ModalDetail from './components/ModalDetail';
import { useShiftMarketTable } from './hooks';

moment.tz.setDefault('Atlantic/Reykjavik');

export interface IShyftMarket {
  id: string;
  status: 'PENDING' | 'SUCCESS' | 'ENDED' | 'DELETED';
  start: number;
  end: number;
  applicants: number;
  section?: ISection;
  skills: ISkill[];
  attributes: IAttribut[];
  last_applicant: number;
  count_id?: string;
  requestHasPending?: boolean;
}

const AppHoursShyftsMarketPage: React.FC = () => {
  const {
    state: { activeDepartment, activeDepartmentId, activeSection },
  } = useContext(AppContext);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [dataSource, setDataSource] = useState<IShyftMarket[]>([]);
  const refDataSource = useRef<any[]>(dataSource);
  refDataSource.current = dataSource;
  const [loadingDataSource, setLoadingDataSource] = useState<boolean>(false);
  const [selectedShift, setSelectedShift] = useState<IShyftMarket | null>(null);
  const [timestamp, setTimestamp] = useState<number>(moment().unix());

  const { columns } = useShiftMarketTable((shift) => setSelectedShift(shift));

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();
    setLoadingDataSource(true);

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/shyfts-market`, {
        cancelToken: cancelTokenSource.token,
        params: {
          departmentId: activeDepartmentId,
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
        if (mounted) {
          setLoadingDataSource(false);
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [activeDepartmentId, activeSection, statusFilter, timestamp]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, dataSource]);

  const onAssign = () => {
    setTimestamp(moment().unix());
  };

  const onWantDelete = (shyft: IShyftMarket) => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('SHYFTS_MARKET.MODAL_DELETE.DESCRIPTION'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      onOk: () => {
        return new Promise((resolve, reject) => {
          axios
            .delete(`${process.env.REACT_APP_API_URL}/v3/shyfts-market/${shyft.id}`, {
              params: {
                departmentId: activeDepartmentId,
                count_id: shyft.count_id,
              },
              headers: {
                'X-Locale': i18n.language,
              },
            })
            .then(() => {
              resolve(true);
              setTimestamp(moment().unix());
            })
            .catch((error) => {
              reject();
              if (error.response?.data?.message) {
                message.error(error.response?.data?.message);
              } else {
                message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
              }
            });
        });
      },
      onCancel: () => {},
    });
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header statusFilter={statusFilter} setStatusFilter={setStatusFilter} />
      <Table
        loading={loadingDataSource}
        dataSource={dataSource}
        columns={columns}
        rowKey="id"
        pagination={false}
        locale={{
          emptyText: (
            <div>
              <h3>{t('SHYFTS_MARKET.NO_DATA.TITLE')}</h3>
              <p>{t('SHYFTS_MARKET.NO_DATA.DESCRIPTION')}</p>
            </div>
          ),
        }}
      />
      <ModalDetail
        activeDepartment={activeDepartment}
        shift={selectedShift}
        onClose={(requestHasPending) => {
          if (selectedShift) {
            setDataSource((prev) =>
              prev.map((sm) =>
                sm.id == selectedShift.id ? { ...sm, requestHasPending: requestHasPending || false } : sm,
              ),
            );
          }
          setSelectedShift(null);
        }}
        onAssign={onAssign}
      />
    </TableView>
  );
};

export default AppHoursShyftsMarketPage;
