import { usePusher } from '@/components/PusherProvider';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { ISwapShiftFilter } from '@/types/swap-shift/filter.model';
import { ISwapShift } from '@/types/swap-shift/swap-shift.model';
import { message, Select, Table } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ModalSwapShiftDetails from './components/ModalSwapShiftDetails';
import { useShiftSwapTable } from './hooks';

interface Props {
  className?: string;
}

const AppHoursShiftSwapRequestsPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
  } = useContext(AppContext);
  const pusher = usePusher();
  const [swapShifts, setSwapShifts] = useState<ISwapShift[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<ISwapShiftFilter>('PENDING');
  const [modalSwapShiftDetailsVisible, setModalSwapShiftDetailsVisible] = useState<boolean>(false);
  const [activeSwapShift, setActiveSwapShift] = useState<ISwapShift | null>(null);

  const { columns } = useShiftSwapTable(
    filter,
    swapShifts,
    setSwapShifts,
    setActiveSwapShift,
    setModalSwapShiftDetailsVisible,
  );

  useEffect(() => {
    if (pusher && activeDepartment) {
      const channel = pusher?.channel(`private-department-${activeDepartment.id}`);
      channel?.bind(`Illuminate\\Notifications\\Events\\BroadcastNotificationCreated`, (payload: any) => {
        if (payload.type == 'refresh' && payload.resource == 'SWAP_SHIFTS') {
          getData();
        }
      });
    }
  }, [pusher, activeDepartment]);

  const getData = () => {
    setLoading(true);
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/swap-shift`, {
        params: {
          departmentId: activeDepartmentId,
          status: filter,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        setSwapShifts(data);
        setLoading(false);
      })
      .catch((err) => {
        console.log(err);
        message.error(t('SWAP_SHIFT.MESSAGES.LOADING_ERROR'));
        setLoading(false);
      });
  };

  useEffect(() => {
    getData();
  }, [filter]);

  const onFilterChange = (filter: ISwapShiftFilter) => {
    setFilter(filter);
  };

  return (
    <TableView className={className}>
      <header>
        <div className="left">
          <h2>{t('SWAP_SHIFT.TITLE')}</h2>
        </div>
        <div className="right">
          <Select
            getPopupContainer={(trigger) => trigger}
            style={{ width: 250 }}
            value={filter}
            onChange={onFilterChange}
          >
            <Select.Option value="ALL">{t('GLOBAL.ALL')}</Select.Option>
            <Select.Option value="PENDING">{t('GLOBAL.PENDING')}</Select.Option>
            <Select.Option value="ACCEPTED">{t('VACATION_REQUESTS.ACCEPTED_PLURAL')}</Select.Option>
            <Select.Option value="INACTIVE">{t('GLOBAL.INACTIVE')}</Select.Option>
          </Select>
        </div>
      </header>
      <Table
        loading={loading}
        dataSource={swapShifts}
        columns={columns}
        rowKey="id"
        pagination={{ position: ['bottomCenter'], hideOnSinglePage: true }}
      />
      {activeSwapShift && (
        <ModalSwapShiftDetails
          filter={filter}
          swapShifts={swapShifts}
          setSwapShifts={setSwapShifts}
          swapShift={activeSwapShift}
          visible={modalSwapShiftDetailsVisible}
          setVisible={setModalSwapShiftDetailsVisible}
        />
      )}
    </TableView>
  );
};

export default styled(AppHoursShiftSwapRequestsPage)`
  .dual-cell {
    margin-top: 20px;
    margin-bottom: 20px;
  }

  .reason {
    max-width: 200px;
    text-overflow: ellipsis;
    overflow: hidden;
    margin: 0;
    display: -webkit-box !important;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    white-space: normal;
  }
`;
