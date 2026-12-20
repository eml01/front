import TableView from '@/layouts/TableView';
import { Table } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Header from './components/Header';
import AppContext from '@/pages/app/context';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import { ICost } from '@/types/cost.model';
import DrawerCost from '@/pages/app/components/drawers/Cost';
import ModalDeleteCost from './modals/ModalDeleteCost';
import axios from 'axios';
import { useClockingTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
}

const SortableElementItem = SortableElement((props: any) => <tr {...props} />);
const SortableContainerItem = SortableContainer((props: any) => <tbody {...props} />);

const ClockingCosts: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const { dispatch } = useContext(AppContext);
  const { activeDepartment, loadingCosts, costs } = useAppState();
  const [activeCost, setActiveCost] = useState<ICost | null>(null);
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [costToDelete, setCostToDelete] = useState<ICost | null>(null);
  const { columns } = useClockingTable(setActiveCost, setDrawerVisible, setCostToDelete);

  useEffect(() => {
    setDrawerVisible(activeCost != null);
  }, [activeCost]);

  const onSearchChange = () => {};

  const onCreate = () => {
    setDrawerVisible(true);
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const oldCosts = [...costs];
    if (costs && oldIndex !== newIndex) {
      dispatch({
        type: 'SET_LOADING_COSTS',
        payload: true,
      });
      const newCosts: ICost[] = arrayMove(costs, oldIndex, newIndex);
      dispatch({
        type: 'SET_COSTS',
        payload: newCosts,
      });
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/costs`,
          {
            ids: newCosts.map((x) => x.id),
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          dispatch({
            type: 'SET_COSTS',
            payload: data,
          });
          dispatch({
            type: 'SET_LOADING_COSTS',
            payload: false,
          });
        })
        .catch((error) => {
          console.log(error);
          dispatch({
            type: 'SET_COSTS',
            payload: oldCosts,
          });
          dispatch({
            type: 'SET_LOADING_COSTS',
            payload: false,
          });
        });
    }
  };

  const DraggableContainer = (props: any) => (
    <SortableContainerItem useDragHandle helperClass="row-dragging" onSortEnd={onSortEnd} {...props} />
  );

  const DraggableBodyRow = ({ className, style, ...restProps }: any) => {
    const index = costs.findIndex((x) => x.id === restProps['data-row-key']);
    return <SortableElementItem index={index} {...restProps} />;
  };

  return (
    <div className={className}>
      <h2>{t('GLOBAL.COSTS')}</h2>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <Header disabled={false} onSearchChange={onSearchChange} onCreate={onCreate} />
          <Table
            loading={loadingCosts}
            dataSource={costs}
            columns={columns}
            rowKey="id"
            pagination={false}
            components={{
              body: {
                wrapper: DraggableContainer,
                row: DraggableBodyRow,
              },
            }}
          />
        </TableView>
      </div>
      <DrawerCost
        cost={activeCost}
        visible={drawerVisible}
        setActiveCost={setActiveCost}
        setDrawerVisible={setDrawerVisible}
      />
      {costToDelete ? <ModalDeleteCost costToDelete={costToDelete} setCostToDelete={setCostToDelete} /> : null}
    </div>
  );
};

export default styled(ClockingCosts)``;
