import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import { IDimona, IV4Dimona } from '@/types/dimona.model';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import { BackTop, Modal, Table } from 'antd';
import { default as Axios } from 'axios';
import 'moment-timezone';
import moment from 'moment-timezone';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import DrawerDimona from '../../../components/drawers/Dimona';
import Consult from './components/Consult';
import DrawerUpdateDimona from './components/DrawerUpdateDimona';
import Header from './components/Header';
import ModalDimonaDetails from './components/ModalDimonaDetails';
import { useDimonaConsult, useDimonaStatement, useDimonas, useErrorDimonas, usePendingDimonas } from './hooks';

interface Props {
  className?: string;
  user?: IUser;
}

const DimonaStatement: React.FC<Props> = ({ className, user }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartmentId, userCategories, loadingUserCategories },
  } = useContext(AppContext);

  const { columns, dates, filters, setDates, onChangeFilters } = useDimonaStatement();

  const { dimonaConsult, loading: loadingConsult } = useDimonaConsult();
  const { dimonas, refetch, loading: loadingDimonas } = useDimonas(dates[0], dates[1], user?.recordId);
  const { dimonas: dimonaErrors, loading: loadingDimonaErrors } = useErrorDimonas(dates[0], dates[1], user);
  const { dimonas: dimonaPending, loading: loadingDimonaPending } = usePendingDimonas(dates[0], dates[1]);

  const [newDimona, setNewDimona] = useState<Partial<IDimona> | null>(null);
  const [activeDimona, setActiveDimona] = useState<IV4Dimona | null>(null);
  const [detailedDimona, setDetailedDimona] = useState<IV4Dimona | null>(null);

  // Remove setData and data state, use useMemo for derived data
  const data: IV4Dimona[] = useMemo(() => {
    const displayDimonas: IV4Dimona[] = [];
    const displayPendingDimonas: IV4Dimona[] = [];

    if (filters.pending && !loadingDimonaPending) {
      displayPendingDimonas.push(
        ...dimonaPending.filter((d) => moment(d.createdAt).format('YYYY-MM-DD') === moment().format('YYYY-MM-DD')),
      );
    }

    if (filters.errors && !loadingDimonaErrors) {
      displayDimonas.push(...dimonaErrors);
    }

    if (filters.states.includes('active') && !loadingDimonas) {
      displayDimonas.push(...dimonas.filter((d) => d.status?.active && !d.status?.cancelled));
    }

    if (filters.states.includes('inactive') && !loadingDimonas) {
      displayDimonas.push(...dimonas.filter((d) => d.status?.active == false && !d.status?.cancelled));
    }

    if (filters.states.includes('locked') && !loadingDimonas) {
      displayDimonas.push(...dimonas.filter((d) => d.status?.locked));
    }

    if (filters.states.includes('cancelled') && !loadingDimonas) {
      displayDimonas.push(...dimonas.filter((d) => d.status?.cancelled));
    }

    return [...displayPendingDimonas, ...displayDimonas];
  }, [
    filters.pending,
    filters.errors,
    filters.states,
    loadingDimonaPending,
    loadingDimonaErrors,
    loadingDimonas,
    dimonaPending,
    dimonaErrors,
    dimonas,
  ]);

  // Filtered data is also derived via useMemo
  const filtered = useMemo(() => {
    if (loadingUserCategories) return [];
    if (loadingDimonas && !filters.errors) return [];
    if (loadingDimonaErrors && filters.errors) return [];
    if (loadingDimonaPending && filters.pending) return [];

    return data.filter((dimona: IV4Dimona) => {
      const search = filters.search.toLowerCase();
      const status = dimona.result?.errorsBlocking
        ? 'error'
        : dimona.pending
        ? 'pending'
        : dimona.status?.locked
        ? 'locked'
        : dimona.status?.cancelled
        ? 'cancelled'
        : dimona.status?.late
        ? 'active'
        : dimona.status?.indefinite
        ? 'active'
        : dimona.status?.cancelled
        ? 'cancelled'
        : !dimona.status?.active
        ? 'inactive'
        : 'active';

      const matchesSearch =
        filters.search !== ''
          ? (dimona.user.firstName && dimona.user.firstName.toLowerCase().includes(search)) ||
            (dimona.user.lastName && dimona.user.lastName.toLowerCase().includes(search)) ||
            (dimona.dimonaPeriodId && dimona.dimonaPeriodId.includes(search)) ||
            (dimona.niss && dimona.niss.includes(search)) ||
            (dimona.comment && dimona.comment.toLowerCase().includes(search)) ||
            (dimona.workerType && dimona.workerType.toLowerCase().includes(search)) ||
            (dimona.user.userStatusId &&
              dimona.user.userStatusId &&
              userCategories.find((status) => status.id == String(dimona.user.userStatusId)) &&
              userCategories
                .find((status) => status.id == String(dimona.user.userStatusId))!
                .name!.toLowerCase()
                .includes(search)) ||
            (status && t(`DIMONA.STATUSES.${status.toUpperCase()}`).toLowerCase().startsWith(search))
          : true;

      const matchesUsers =
        filters.users.length > 0 ? dimona.user.recordId && filters.users.includes(dimona.user.recordId) : true;

      const matchesFilter = filters.filter
        ? filters.filter == 'all'
          ? true
          : filters.filter == 'scheduled'
          ? dimona.result.scheduled
          : filters.filter == 'not-scheduled'
          ? !dimona.result.scheduled
          : false
        : true;
      const matchesTypes = filters.types.length > 0 ? filters.types.includes(dimona.workerType) : true;

      return matchesSearch && matchesUsers && matchesFilter && matchesTypes;
    });
  }, [
    data,
    filters,
    loadingDimonas,
    loadingDimonaErrors,
    loadingUserCategories,
    loadingDimonaPending,
    t,
    userCategories,
  ]);

  useEffect(() => {
    if (user && user.recordId) {
      onChangeFilters({ ...filters, users: [user.recordId] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const onDelete = (dimondaId: string) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('DIMONA.MODAL_DELETE.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => handleDelete(dimondaId),
      onCancel: () => {},
    });
  };

  const handleDelete = (dimonaId: string) => {
    Axios.delete(`${process.env.REACT_APP_API_URL}/v3/dimona/${dimonaId}`, {
      params: {
        departmentId: activeDepartmentId,
      },
    })
      .then(() => {
        refetch();
        setActiveDimona(null);
        setDetailedDimona(null);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onLock = (dimonaId: string) => {
    Modal.confirm({
      className: 'modal-danger',
      title: t('GLOBAL.ENCLOSURE'),
      icon: null,
      content: t('DIMONA.MODAL_LOCK_DIMONA.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.ENCLOSE'),
      okType: 'danger',
      onOk: () => handleLock(dimonaId),
      onCancel: () => {},
    });
  };

  const handleLock = (dimonaId: string) => {
    Axios.patch(
      `${process.env.REACT_APP_API_URL}/v3/dimona/${dimonaId}`,
      {
        locked: true,
      },
      {
        params: {
          departmentId: activeDepartmentId,
        },
      },
    )
      .then((response) => {
        refetch();
        setActiveDimona(null);
        setDetailedDimona(null);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onUpdateFromOnss = () => {
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/dimona/consult`, null, {
      params: {
        departmentId: activeDepartmentId,
      },
    }).then(({ data }) => {
      client.invalidateQueries({ queryKey: ['get-dimona-consult'] });
    });
  };

  const onRow = (dimona: IV4Dimona) => ({
    onClick: () => {
      setDetailedDimona(dimona);
    },
  });

  const onCreateDimona = () => {
    setNewDimona(
      user
        ? {
            user: {
              recordId: user.recordId!,
              displayName: user.displayName!,
            },
          }
        : {},
    );
  };

  const onUpdateDimona = () => {
    setActiveDimona(detailedDimona);
  };

  const onSave = () => {
    refetch();
    setActiveDimona(null);
    setDetailedDimona(null);
  };

  const [selectedDimonas, setSelectedDimonas] = useState<IV4Dimona[]>([]);

  const rowSelection = {
    onChange: (selectedRowKeys: React.Key[], selectedRows: IV4Dimona[]) => {
      setSelectedDimonas(selectedRows);
    },
    getCheckboxProps: (record: IV4Dimona) => ({
      disabled: record.user.recordId != null,
    }),
  };

  return (
    <React.Fragment>
      <TableView className={className}>
        <Header
          user={user}
          onCreateDimona={onCreateDimona}
          onUpdateFromOnss={onUpdateFromOnss}
          dates={dates}
          setDates={setDates}
          filters={filters}
          setFilters={onChangeFilters}
          dimonaErrors={dimonaErrors}
          dimonaPending={dimonaPending.filter(
            (d) => moment(d.createdAt).format('YYYY-MM-DD') === moment().format('YYYY-MM-DD'),
          )}
          isConsultProcessing={!loadingConsult && dimonaConsult.processing}
          selectedDimonas={selectedDimonas}
          setSelectedDimonas={setSelectedDimonas}
        />
        <Consult isProcessing={!loadingConsult && dimonaConsult.processing} />
        <Table
          dataSource={filtered}
          columns={columns}
          loading={filters.pending ? loadingDimonaPending : filters.errors ? loadingDimonaErrors : loadingDimonas}
          rowKey="id"
          pagination={{ position: ['bottomRight'], defaultPageSize: 25 }}
          onRow={onRow}
          rowClassName={(dimona) =>
            `${dimona.user.recordId && !filters.errors && !filters.pending ? 'zoomable' : ''} row-clickable`
          }
          rowSelection={{
            type: 'checkbox',
            ...rowSelection,
          }}
        />
      </TableView>
      <DrawerDimona visible={!!newDimona} dimona={newDimona} onClose={() => setNewDimona(null)} onSave={onSave} />
      <DrawerUpdateDimona
        visible={!!activeDimona}
        onClose={() => setActiveDimona(null)}
        onSave={onSave}
        activeDimona={activeDimona}
      />
      <ModalDimonaDetails
        activeDimona={detailedDimona}
        visible={!!detailedDimona}
        setVisible={() => {
          setDetailedDimona(null);
        }}
        onUpdateDimona={onUpdateDimona}
        onCloseDimona={onLock}
        onDeleteDimona={onDelete}
      />
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big" style={{ backgroundColor: '#00000039', padding: '15px', borderRadius: '50%' }}></i>
      </BackTop>
    </React.Fragment>
  );
};

export default styled(DimonaStatement)`
  .ant-table-row {
    &.processing {
      background-color: antiquewhite;
    }
    &.zoomable {
      cursor: zoom-in;
    }
  }
  .ant-table-thead {
    .ant-table-cell {
      padding: 16px 10px;
    }
  }
  .ant-table-tbody {
    .ant-table-cell {
      padding: 10px 10px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .light-gray {
      color: #999;
    }
  }
`;
